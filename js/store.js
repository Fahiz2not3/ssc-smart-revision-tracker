(function (global) {
  'use strict';

  var DateUtils = global.SSCDateUtils;

  var STORAGE_KEY = 'ssc_smart_revision_tracker_v1';
  var SCHEMA_VERSION = 1;

  var SUBJECTS = ['Maths', 'Reasoning', 'English', 'GK'];

  var DEFAULT_INTERVALS = [
    { label: 'R1', days: 1 },
    { label: 'R2', days: 3 },
    { label: 'R3', days: 7 },
    { label: 'R4', days: 15 },
    { label: 'R5', days: 30 },
    { label: 'R6', days: 60 },
    { label: 'R7', days: 120 }
  ];

  function cloneIntervals(intervals) {
    return intervals.map(function (item, idx) {
      return {
        label: item.label || ('R' + (idx + 1)),
        days: parseInt(item.days, 10)
      };
    });
  }

  function generateId() {
    return (
      'ent_' +
      Date.now().toString(36) +
      '_' +
      Math.random().toString(36).slice(2, 8)
    );
  }

  function buildRevisions(studyDate, intervals, existingRevisions) {
    return intervals.map(function (interval, idx) {
      var prev = existingRevisions && existingRevisions[idx] ? existingRevisions[idx] : null;
      return {
        label: interval.label || ('R' + (idx + 1)),
        intervalDays: interval.days,
        dueDate: DateUtils.addDaysISO(studyDate, interval.days),
        completed: prev ? Boolean(prev.completed) : false,
        completedAt: prev && prev.completed ? prev.completedAt || null : null,
        completedDate: prev && prev.completed ? prev.completedDate || null : null
      };
    });
  }

  function createDefaultState() {
    return {
      version: SCHEMA_VERSION,
      settings: {
        intervals: cloneIntervals(DEFAULT_INTERVALS)
      },
      entries: []
    };
  }

  function sanitizeState(raw) {
    var base = createDefaultState();
    if (!raw || typeof raw !== 'object') return base;

    if (
      raw.settings &&
      Array.isArray(raw.settings.intervals) &&
      raw.settings.intervals.length === DEFAULT_INTERVALS.length
    ) {
      var validIntervals = raw.settings.intervals.every(function (it) {
        return it && Number.isInteger(Number(it.days)) && Number(it.days) >= 1;
      });
      if (validIntervals) {
        base.settings.intervals = raw.settings.intervals.map(function (it, idx) {
          return {
            label: 'R' + (idx + 1),
            days: parseInt(it.days, 10)
          };
        });
      }
    }

    if (Array.isArray(raw.entries)) {
      base.entries = raw.entries
        .filter(function (entry) {
          return (
            entry &&
            typeof entry === 'object' &&
            SUBJECTS.indexOf(entry.subject) !== -1 &&
            typeof entry.topic === 'string' &&
            entry.topic.trim().length > 0 &&
            DateUtils.parseISO(entry.studyDate)
          );
        })
        .map(function (entry) {
          var q = parseInt(entry.questions, 10);
          var questions = isNaN(q) || q < 0 ? 0 : q;
          var revisions = [];
          if (Array.isArray(entry.revisions) && entry.revisions.length > 0) {
            revisions = entry.revisions.map(function (rev, idx) {
              var fallbackInterval = base.settings.intervals[idx]
                ? base.settings.intervals[idx].days
                : 1;
              var days = parseInt(rev.intervalDays, 10);
              if (isNaN(days) || days < 1) days = fallbackInterval;
              var dueDate = DateUtils.parseISO(rev.dueDate)
                ? rev.dueDate
                : DateUtils.addDaysISO(entry.studyDate, days);
              return {
                label: rev.label || ('R' + (idx + 1)),
                intervalDays: days,
                dueDate: dueDate,
                completed: Boolean(rev.completed),
                completedAt: rev.completed ? rev.completedAt || null : null,
                completedDate: rev.completed ? rev.completedDate || null : null
              };
            });
          } else {
            revisions = buildRevisions(entry.studyDate, base.settings.intervals, null);
          }

          return {
            id: typeof entry.id === 'string' && entry.id ? entry.id : generateId(),
            subject: entry.subject,
            topic: entry.topic.trim(),
            questions: questions,
            studyDate: entry.studyDate,
            createdAt: entry.createdAt || new Date().toISOString(),
            updatedAt: entry.updatedAt || new Date().toISOString(),
            revisions: revisions
          };
        });
    }

    return base;
  }

  function createStore(storageAdapter) {
    var storage = storageAdapter || getDefaultStorage();
    var state = loadState();
    var listeners = [];

    function getDefaultStorage() {
      try {
        if (global.localStorage) {
          var probe = '__ssc_probe__';
          global.localStorage.setItem(probe, '1');
          global.localStorage.removeItem(probe);
          return global.localStorage;
        }
      } catch (e) {
        // Fallback to in-memory store if localStorage is blocked
      }
      var memory = {};
      return {
        getItem: function (k) {
          return Object.prototype.hasOwnProperty.call(memory, k) ? memory[k] : null;
        },
        setItem: function (k, v) {
          memory[k] = String(v);
        }
      };
    }

    function loadState() {
      try {
        var rawStr = storage.getItem(STORAGE_KEY);
        if (!rawStr) return createDefaultState();
        var parsed = JSON.parse(rawStr);
        return sanitizeState(parsed);
      } catch (e) {
        return createDefaultState();
      }
    }

    function persist() {
      try {
        storage.setItem(STORAGE_KEY, JSON.stringify(state));
      } catch (e) {
        // Ignore storage quota errors cleanly
      }
      listeners.forEach(function (fn) {
        try {
          fn(state);
        } catch (err) {
          // Ignore listener error
        }
      });
    }

    function subscribe(fn) {
      listeners.push(fn);
      return function () {
        listeners = listeners.filter(function (l) {
          return l !== fn;
        });
      };
    }

    function getState() {
      return state;
    }

    function getIntervals() {
      return cloneIntervals(state.settings.intervals);
    }

    function getEntries() {
      return state.entries.slice();
    }

    function getEntryById(id) {
      for (var i = 0; i < state.entries.length; i++) {
        if (state.entries[i].id === id) return state.entries[i];
      }
      return null;
    }

    function validateEntryInput(data) {
      if (!data || SUBJECTS.indexOf(data.subject) === -1) {
        throw new Error('Please choose a valid subject (Maths, Reasoning, English, or GK).');
      }
      var topic = typeof data.topic === 'string' ? data.topic.trim() : '';
      if (!topic) {
        throw new Error('Please enter a topic name.');
      }
      var questions = parseInt(data.questions, 10);
      if (isNaN(questions) || questions < 0) {
        throw new Error('Please enter a valid number of questions (0 or more).');
      }
      if (!DateUtils.parseISO(data.studyDate)) {
        throw new Error('Please select a valid original study date.');
      }
      return {
        subject: data.subject,
        topic: topic,
        questions: questions,
        studyDate: data.studyDate
      };
    }

    function addEntry(data) {
      var clean = validateEntryInput(data);
      var now = new Date().toISOString();
      var entry = {
        id: generateId(),
        subject: clean.subject,
        topic: clean.topic,
        questions: clean.questions,
        studyDate: clean.studyDate,
        createdAt: now,
        updatedAt: now,
        revisions: buildRevisions(clean.studyDate, state.settings.intervals, null)
      };
      state.entries.push(entry);
      persist();
      return entry;
    }

    function updateEntry(id, updates) {
      var entry = getEntryById(id);
      if (!entry) throw new Error('Study entry not found.');

      var clean = validateEntryInput({
        subject: updates.subject !== undefined ? updates.subject : entry.subject,
        topic: updates.topic !== undefined ? updates.topic : entry.topic,
        questions: updates.questions !== undefined ? updates.questions : entry.questions,
        studyDate: updates.studyDate !== undefined ? updates.studyDate : entry.studyDate
      });

      var studyDateChanged = clean.studyDate !== entry.studyDate;
      entry.subject = clean.subject;
      entry.topic = clean.topic;
      entry.questions = clean.questions;
      entry.studyDate = clean.studyDate;
      entry.updatedAt = new Date().toISOString();

      if (studyDateChanged) {
        entry.revisions = entry.revisions.map(function (rev, idx) {
          var days = rev.intervalDays || (state.settings.intervals[idx] ? state.settings.intervals[idx].days : 1);
          return {
            label: rev.label || ('R' + (idx + 1)),
            intervalDays: days,
            dueDate: DateUtils.addDaysISO(clean.studyDate, days),
            completed: Boolean(rev.completed),
            completedAt: rev.completed ? rev.completedAt : null,
            completedDate: rev.completed ? rev.completedDate : null
          };
        });
      }

      persist();
      return entry;
    }

    function deleteEntry(id) {
      var before = state.entries.length;
      state.entries = state.entries.filter(function (e) {
        return e.id !== id;
      });
      if (state.entries.length !== before) {
        persist();
        return true;
      }
      return false;
    }

    function toggleRevision(entryId, revisionIndex, forceCompleted) {
      var entry = getEntryById(entryId);
      if (!entry || !entry.revisions[revisionIndex]) {
        throw new Error('Revision not found.');
      }
      var rev = entry.revisions[revisionIndex];
      var nextCompleted =
        typeof forceCompleted === 'boolean' ? forceCompleted : !rev.completed;

      rev.completed = nextCompleted;
      if (nextCompleted) {
        rev.completedAt = new Date().toISOString();
        rev.completedDate = DateUtils.getTodayISO();
      } else {
        rev.completedAt = null;
        rev.completedDate = null;
      }
      entry.updatedAt = new Date().toISOString();
      persist();
      return rev;
    }

    function updateIntervals(dayValues, applyToExistingPending) {
      if (!Array.isArray(dayValues) || dayValues.length !== DEFAULT_INTERVALS.length) {
        throw new Error('Exactly 7 revision intervals (R1–R7) are required.');
      }
      var newIntervals = dayValues.map(function (val, idx) {
        var num = parseInt(val, 10);
        if (isNaN(num) || num < 1 || num > 3650) {
          throw new Error('Interval R' + (idx + 1) + ' must be between 1 and 3650 days.');
        }
        return {
          label: 'R' + (idx + 1),
          days: num
        };
      });

      state.settings.intervals = newIntervals;

      if (applyToExistingPending) {
        state.entries.forEach(function (entry) {
          entry.revisions = entry.revisions.map(function (rev, idx) {
            var targetInterval = newIntervals[idx];
            if (!targetInterval) return rev;
            if (rev.completed) return rev;
            return {
              label: targetInterval.label,
              intervalDays: targetInterval.days,
              dueDate: DateUtils.addDaysISO(entry.studyDate, targetInterval.days),
              completed: false,
              completedAt: null,
              completedDate: null
            };
          });
          entry.updatedAt = new Date().toISOString();
        });
      }

      persist();
      return getIntervals();
    }

    function resetIntervalsToDefault(applyToExistingPending) {
      var defaults = DEFAULT_INTERVALS.map(function (it) {
        return it.days;
      });
      return updateIntervals(defaults, applyToExistingPending);
    }

    function getStudyLogForDate(dateISO) {
      var matching = state.entries.filter(function (e) {
        return e.studyDate === dateISO;
      });
      var groups = [];
      SUBJECTS.forEach(function (subj) {
        var items = matching.filter(function (e) {
          return e.subject === subj;
        });
        if (items.length > 0) {
          groups.push({ subject: subj, entries: items });
        }
      });
      return {
        totalEntries: matching.length,
        totalQuestions: matching.reduce(function (sum, e) {
          return sum + (e.questions || 0);
        }, 0),
        groups: groups
      };
    }

    function getRevisionsDueForDate(dateISO) {
      var list = [];
      state.entries.forEach(function (entry) {
        entry.revisions.forEach(function (rev, idx) {
          if (rev.dueDate === dateISO) {
            list.push({
              entry: entry,
              revision: rev,
              revisionIndex: idx
            });
          }
        });
      });

      // Pending first, then R1..R7 order, then subject order, then topic name
      list.sort(function (a, b) {
        if (a.revision.completed !== b.revision.completed) {
          return a.revision.completed ? 1 : -1;
        }
        if (a.revisionIndex !== b.revisionIndex) {
          return a.revisionIndex - b.revisionIndex;
        }
        var sDiff = SUBJECTS.indexOf(a.entry.subject) - SUBJECTS.indexOf(b.entry.subject);
        if (sDiff !== 0) return sDiff;
        return a.entry.topic.localeCompare(b.entry.topic);
      });

      return list;
    }

    function getDateActivityMap() {
      var map = {};
      function ensure(dateISO) {
        if (!map[dateISO]) {
          map[dateISO] = {
            studyCount: 0,
            dueTotal: 0,
            duePending: 0,
            dueCompleted: 0
          };
        }
        return map[dateISO];
      }

      state.entries.forEach(function (entry) {
        ensure(entry.studyDate).studyCount += 1;
        entry.revisions.forEach(function (rev) {
          var cell = ensure(rev.dueDate);
          cell.dueTotal += 1;
          if (rev.completed) {
            cell.dueCompleted += 1;
          } else {
            cell.duePending += 1;
          }
        });
      });

      return map;
    }

    function searchEntries(filters) {
      var query = filters && typeof filters.query === 'string'
        ? filters.query.trim().toLowerCase()
        : '';
      var subject = filters && filters.subject ? filters.subject : 'All';
      var dateFilter = filters && filters.dateISO ? filters.dateISO : '';

      var parsedQueryDate = query ? DateUtils.parseFlexibleDateInput(query) : null;

      var results = state.entries.filter(function (entry) {
        if (subject !== 'All' && entry.subject !== subject) {
          return false;
        }

        if (dateFilter) {
          var matchesSelectedDate =
            entry.studyDate === dateFilter ||
            entry.revisions.some(function (r) {
              return r.dueDate === dateFilter;
            });
          if (!matchesSelectedDate) return false;
        }

        if (!query) return true;

        if (parsedQueryDate) {
          if (entry.studyDate === parsedQueryDate) return true;
          if (
            entry.revisions.some(function (r) {
              return r.dueDate === parsedQueryDate;
            })
          ) {
            return true;
          }
        }

        var topicMatch = entry.topic.toLowerCase().indexOf(query) !== -1;
        var subjectMatch = entry.subject.toLowerCase().indexOf(query) !== -1;
        var studyDDMM = DateUtils.formatDDMMYYYY(entry.studyDate).toLowerCase();
        var studyDisplay = DateUtils.formatDisplayDate(entry.studyDate).toLowerCase();
        var dateTextMatch =
          studyDDMM.indexOf(query) !== -1 ||
          studyDisplay.indexOf(query) !== -1 ||
          entry.studyDate.indexOf(query) !== -1 ||
          entry.revisions.some(function (r) {
            return (
              DateUtils.formatDDMMYYYY(r.dueDate).toLowerCase().indexOf(query) !== -1 ||
              DateUtils.formatDisplayDate(r.dueDate).toLowerCase().indexOf(query) !== -1
            );
          });

        return topicMatch || subjectMatch || dateTextMatch;
      });

      results.sort(function (a, b) {
        if (a.studyDate !== b.studyDate) {
          return a.studyDate > b.studyDate ? -1 : 1;
        }
        return b.createdAt.localeCompare(a.createdAt);
      });

      return results;
    }

    function getTopicSuggestions(subject) {
      var seen = {};
      var list = [];
      state.entries.forEach(function (entry) {
        if (subject && entry.subject !== subject) return;
        var key = entry.topic.trim().toLowerCase();
        if (!seen[key]) {
          seen[key] = true;
          list.push(entry.topic.trim());
        }
      });
      list.sort(function (a, b) {
        return a.localeCompare(b);
      });
      return list;
    }

    function getStats(referenceTodayISO) {
      var today = referenceTodayISO || DateUtils.getTodayISO();
      var totalTopics = state.entries.length;
      var totalQuestions = 0;
      var totalRevisionsCompleted = 0;
      var totalRevisionsPending = 0;
      var overduePending = 0;
      var dueTodayPending = 0;
      var upcomingPending = 0;

      var subjectMap = {};
      SUBJECTS.forEach(function (subj) {
        subjectMap[subj] = {
          subject: subj,
          topicsCount: 0,
          questionsCount: 0,
          revisionsTotal: 0,
          revisionsCompleted: 0,
          revisionsPending: 0
        };
      });

      state.entries.forEach(function (entry) {
        var bucket = subjectMap[entry.subject];
        bucket.topicsCount += 1;
        bucket.questionsCount += entry.questions || 0;
        totalQuestions += entry.questions || 0;

        entry.revisions.forEach(function (rev) {
          bucket.revisionsTotal += 1;
          if (rev.completed) {
            bucket.revisionsCompleted += 1;
            totalRevisionsCompleted += 1;
          } else {
            bucket.revisionsPending += 1;
            totalRevisionsPending += 1;
            if (rev.dueDate < today) {
              overduePending += 1;
            } else if (rev.dueDate === today) {
              dueTodayPending += 1;
            } else {
              upcomingPending += 1;
            }
          }
        });
      });

      return {
        totalTopics: totalTopics,
        totalQuestions: totalQuestions,
        totalRevisionsCompleted: totalRevisionsCompleted,
        totalRevisionsPending: totalRevisionsPending,
        overduePending: overduePending,
        dueTodayPending: dueTodayPending,
        upcomingPending: upcomingPending,
        bySubject: SUBJECTS.map(function (s) {
          return subjectMap[s];
        })
      };
    }

    function exportData() {
      return JSON.stringify(
        {
          app: 'SSC Smart Revision Tracker',
          exportedAt: new Date().toISOString(),
          data: state
        },
        null,
        2
      );
    }

    function importData(jsonString) {
      var parsed = JSON.parse(jsonString);
      var payload = parsed && parsed.data ? parsed.data : parsed;
      if (!payload || !Array.isArray(payload.entries)) {
        throw new Error('Invalid backup file format.');
      }
      state = sanitizeState(payload);
      persist();
      return state;
    }

    function clearAllData() {
      state = createDefaultState();
      persist();
    }

    return {
      SUBJECTS: SUBJECTS,
      DEFAULT_INTERVALS: DEFAULT_INTERVALS,
      subscribe: subscribe,
      getState: getState,
      getIntervals: getIntervals,
      getEntries: getEntries,
      getEntryById: getEntryById,
      addEntry: addEntry,
      updateEntry: updateEntry,
      deleteEntry: deleteEntry,
      toggleRevision: toggleRevision,
      updateIntervals: updateIntervals,
      resetIntervalsToDefault: resetIntervalsToDefault,
      getStudyLogForDate: getStudyLogForDate,
      getRevisionsDueForDate: getRevisionsDueForDate,
      getDateActivityMap: getDateActivityMap,
      searchEntries: searchEntries,
      getTopicSuggestions: getTopicSuggestions,
      getStats: getStats,
      exportData: exportData,
      importData: importData,
      clearAllData: clearAllData
    };
  }

  global.SSCStoreFactory = {
    SUBJECTS: SUBJECTS,
    DEFAULT_INTERVALS: DEFAULT_INTERVALS,
    createStore: createStore
  };
})(window);
