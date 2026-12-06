(function (global) {
  'use strict';

  var DateUtils = global.SSCDateUtils;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function createUI(store) {
    var state = {
      activeView: 'timeline',
      selectedDate: DateUtils.getTodayISO(),
      calendarYear: 2026,
      calendarMonth: 12,
      detailEntryId: null,
      entryModalSubject: 'Maths',
      searchQuery: '',
      searchSubject: 'All',
      searchDateISO: '',
      confirmAction: null
    };

    var todayParts = DateUtils.parseISO(state.selectedDate);
    if (todayParts) {
      state.calendarYear = todayParts.year;
      state.calendarMonth = todayParts.month;
    }

    var els = {
      headerSubtitle: document.getElementById('header-subtitle'),
      timelineHeaderActions: document.getElementById('timeline-header-actions'),
      btnJumpToday: document.getElementById('btn-jump-today'),
      btnGoToDate: document.getElementById('btn-go-to-date'),
      btnOpenCalendar: document.getElementById('btn-open-calendar'),

      views: {
        timeline: document.getElementById('view-timeline'),
        search: document.getElementById('view-search'),
        stats: document.getElementById('view-stats'),
        settings: document.getElementById('view-settings')
      },
      navItems: document.querySelectorAll('.nav-item'),

      // Timeline
      btnPrevDay: document.getElementById('btn-prev-day'),
      btnNextDay: document.getElementById('btn-next-day'),
      btnCenterDate: document.getElementById('btn-center-date'),
      labelPrevDay: document.getElementById('label-prev-day'),
      labelNextDay: document.getElementById('label-next-day'),
      labelRelativeDay: document.getElementById('label-relative-day'),
      labelSelectedDate: document.getElementById('label-selected-date'),
      timelineSwipeArea: document.getElementById('timeline-swipe-area'),
      studyLogCount: document.getElementById('study-log-count'),
      studyLogContainer: document.getElementById('study-log-container'),
      btnAddForDay: document.getElementById('btn-add-for-day'),
      revisionsDueCount: document.getElementById('revisions-due-count'),
      revisionsDueMeta: document.getElementById('revisions-due-meta'),
      revisionsDueContainer: document.getElementById('revisions-due-container'),

      // FAB
      btnFabAdd: document.getElementById('btn-fab-add'),

      // Search
      searchQueryInput: document.getElementById('search-query-input'),
      btnClearSearchQuery: document.getElementById('btn-clear-search-query'),
      searchSubjectChips: document.getElementById('search-subject-chips'),
      searchDateInput: document.getElementById('search-date-input'),
      btnClearSearchDate: document.getElementById('btn-clear-search-date'),
      searchResultsCount: document.getElementById('search-results-count'),
      searchResultsContainer: document.getElementById('search-results-container'),

      // Stats
      statsContainer: document.getElementById('stats-container'),

      // Settings
      intervalsForm: document.getElementById('intervals-form'),
      intervalsInputsGrid: document.getElementById('intervals-inputs-grid'),
      chkApplyExistingPending: document.getElementById('chk-apply-existing-pending'),
      btnResetIntervals: document.getElementById('btn-reset-intervals'),
      btnExportData: document.getElementById('btn-export-data'),
      inputImportData: document.getElementById('input-import-data'),
      btnClearAllData: document.getElementById('btn-clear-all-data'),

      // Modals
      modalEntry: document.getElementById('modal-entry'),
      modalEntryTitle: document.getElementById('modal-entry-title'),
      entryForm: document.getElementById('entry-form'),
      entryIdInput: document.getElementById('entry-id-input'),
      entrySubjectPicker: document.getElementById('entry-subject-picker'),
      entryTopicInput: document.getElementById('entry-topic-input'),
      topicSuggestionsList: document.getElementById('topic-suggestions-list'),
      entryQuestionsInput: document.getElementById('entry-questions-input'),
      entryDateInput: document.getElementById('entry-date-input'),
      entryDateFormattedHint: document.getElementById('entry-date-formatted-hint'),
      entrySchedulePills: document.getElementById('entry-schedule-pills'),
      entryFormError: document.getElementById('entry-form-error'),
      btnSaveEntry: document.getElementById('btn-save-entry'),

      modalDetail: document.getElementById('modal-detail'),
      detailSubjectBadge: document.getElementById('detail-subject-badge'),
      detailTopicTitle: document.getElementById('detail-topic-title'),
      detailModalBody: document.getElementById('detail-modal-body'),
      btnDetailDelete: document.getElementById('btn-detail-delete'),
      btnDetailEdit: document.getElementById('btn-detail-edit'),

      modalCalendar: document.getElementById('modal-calendar'),
      calendarMonthTitle: document.getElementById('calendar-month-title'),
      btnCalPrevMonth: document.getElementById('btn-cal-prev-month'),
      btnCalNextMonth: document.getElementById('btn-cal-next-month'),
      btnCalToday: document.getElementById('btn-cal-today'),
      calendarGrid: document.getElementById('calendar-grid'),

      modalGotoDate: document.getElementById('modal-goto-date'),
      gotoDateForm: document.getElementById('goto-date-form'),
      gotoDaySelect: document.getElementById('goto-day-select'),
      gotoMonthSelect: document.getElementById('goto-month-select'),
      gotoYearSelect: document.getElementById('goto-year-select'),
      btnGotoToday: document.getElementById('btn-goto-today'),

      modalConfirm: document.getElementById('modal-confirm'),
      confirmTitle: document.getElementById('confirm-title'),
      confirmMessage: document.getElementById('confirm-message'),
      btnConfirmOk: document.getElementById('btn-confirm-ok'),

      toast: document.getElementById('toast')
    };

    var toastTimer = null;

    function showToast(message) {
      els.toast.textContent = message;
      els.toast.classList.remove('hidden');
      if (toastTimer) clearTimeout(toastTimer);
      toastTimer = setTimeout(function () {
        els.toast.classList.add('hidden');
      }, 2600);
    }

    function openModal(modalEl) {
      modalEl.classList.remove('hidden');
    }

    function closeModal(modalEl) {
      modalEl.classList.add('hidden');
    }

    function closeAllModals() {
      [
        els.modalEntry,
        els.modalDetail,
        els.modalCalendar,
        els.modalGotoDate,
        els.modalConfirm
      ].forEach(closeModal);
    }

    function isAnyModalOpen() {
      return [
        els.modalEntry,
        els.modalDetail,
        els.modalCalendar,
        els.modalGotoDate,
        els.modalConfirm
      ].some(function (m) {
        return !m.classList.contains('hidden');
      });
    }

    // ---------------- View Switching ----------------
    function switchView(viewName) {
      state.activeView = viewName;
      Object.keys(els.views).forEach(function (key) {
        els.views[key].classList.toggle('active', key === viewName);
      });
      els.navItems.forEach(function (btn) {
        btn.classList.toggle('active', btn.dataset.view === viewName);
      });

      var subtitles = {
        timeline: 'Daily Timeline',
        search: 'Search Topics',
        stats: 'Preparation Stats',
        settings: 'Settings'
      };
      els.headerSubtitle.textContent = subtitles[viewName] || 'Daily Timeline';
      els.timelineHeaderActions.classList.toggle('hidden', viewName !== 'timeline');
      els.btnFabAdd.classList.toggle('hidden', viewName === 'settings');

      renderActiveView();
    }

    function renderActiveView() {
      if (state.activeView === 'timeline') renderTimeline();
      else if (state.activeView === 'search') renderSearch();
      else if (state.activeView === 'stats') renderStats();
      else if (state.activeView === 'settings') renderSettings();

      if (!els.modalDetail.classList.contains('hidden') && state.detailEntryId) {
        renderDetailModal(state.detailEntryId);
      }
    }

    // ---------------- Timeline View ----------------
    function setSelectedDate(newISO, slideDirection) {
      if (!DateUtils.parseISO(newISO)) return;
      state.selectedDate = newISO;
      var parsed = DateUtils.parseISO(newISO);
      if (parsed) {
        state.calendarYear = parsed.year;
        state.calendarMonth = parsed.month;
      }

      if (slideDirection) {
        els.timelineSwipeArea.classList.remove('slide-left', 'slide-right');
        void els.timelineSwipeArea.offsetWidth;
        els.timelineSwipeArea.classList.add(slideDirection === 'left' ? 'slide-left' : 'slide-right');
      }

      if (state.activeView !== 'timeline') {
        switchView('timeline');
      } else {
        renderTimeline();
      }
    }

    function shiftSelectedDate(deltaDays) {
      var next = DateUtils.addDaysISO(state.selectedDate, deltaDays);
      setSelectedDate(next, deltaDays > 0 ? 'left' : 'right');
    }

    function renderTimeline() {
      var todayISO = DateUtils.getTodayISO();
      var prevISO = DateUtils.addDaysISO(state.selectedDate, -1);
      var nextISO = DateUtils.addDaysISO(state.selectedDate, 1);

      els.labelPrevDay.textContent = DateUtils.formatShortDate(prevISO, false);
      els.labelNextDay.textContent = DateUtils.formatShortDate(nextISO, false);
      els.labelSelectedDate.textContent = DateUtils.formatDisplayDate(state.selectedDate);
      els.labelRelativeDay.textContent = DateUtils.getRelativeDayLabel(state.selectedDate, todayISO);
      els.btnJumpToday.classList.toggle('hidden', state.selectedDate === todayISO);

      renderStudyLogSection();
      renderRevisionsDueSection();
    }

    function renderStudyLogSection() {
      var log = store.getStudyLogForDate(state.selectedDate);
      els.studyLogCount.textContent =
        log.totalEntries === 1
          ? '1 topic · ' + log.totalQuestions + ' Qs'
          : log.totalEntries + ' topics · ' + log.totalQuestions + ' Qs';

      if (log.totalEntries === 0) {
        els.studyLogContainer.innerHTML =
          '<div class="empty-box empty-box-compact">' +
          '<span>No topics logged on ' + escapeHtml(DateUtils.formatDDMMYYYY(state.selectedDate)) + '.</span>' +
          '<button type="button" class="btn btn-secondary btn-sm" id="btn-empty-add-study">+ Log Topic</button>' +
          '</div>';
        var emptyBtn = document.getElementById('btn-empty-add-study');
        if (emptyBtn) {
          emptyBtn.addEventListener('click', function () {
            openAddEntryModal(state.selectedDate);
          });
        }
        return;
      }

      var html = '<div class="study-log-groups">';
      log.groups.forEach(function (group) {
        html += '<div class="study-group-card">';
        html += '<div class="study-group-header">';
        html += '<span class="subject-badge subject-' + escapeHtml(group.subject) + '">' + escapeHtml(group.subject) + '</span>';
        html += '<span class="section-meta">' + group.entries.length + (group.entries.length === 1 ? ' topic' : ' topics') + '</span>';
        html += '</div>';
        html += '<div class="study-group-list">';
        group.entries.forEach(function (entry) {
          var doneCount = entry.revisions.filter(function (r) { return r.completed; }).length;
          html += '<button type="button" class="study-topic-row" data-open-detail="' + escapeHtml(entry.id) + '">';
          html += '<span class="study-topic-name">' + escapeHtml(entry.topic) + '</span>';
          html += '<span class="study-topic-meta">';
          html += '<span>(' + entry.questions + ' Questions)</span>';
          html += '<span class="mini-progress-pill">' + doneCount + '/' + entry.revisions.length + ' ✓</span>';
          html += '</span>';
          html += '</button>';
        });
        html += '</div></div>';
      });
      html += '</div>';
      els.studyLogContainer.innerHTML = html;
    }

    function renderRevisionsDueSection() {
      var items = store.getRevisionsDueForDate(state.selectedDate);
      var pendingCount = items.filter(function (it) { return !it.revision.completed; }).length;
      var completedCount = items.length - pendingCount;

      els.revisionsDueCount.textContent = pendingCount + ' due';
      els.revisionsDueMeta.textContent = items.length > 0
        ? completedCount + ' of ' + items.length + ' completed'
        : '';

      if (items.length === 0) {
        els.revisionsDueContainer.innerHTML =
          '<div class="empty-box">' +
          'No revisions scheduled for ' + escapeHtml(DateUtils.formatDisplayDate(state.selectedDate)) + '.' +
          '</div>';
        return;
      }

      var html = '<div class="revision-list">';
      items.forEach(function (item) {
        var entry = item.entry;
        var rev = item.revision;
        var completed = rev.completed;
        var cardClass = completed ? 'revision-card is-completed' : 'revision-card';

        html += '<article class="' + cardClass + '">';
        html += '<div class="revision-card-top">';
        html += '<div class="revision-card-info" data-open-detail="' + escapeHtml(entry.id) + '">';
        html += '<div class="revision-badges">';
        html += '<span class="rev-stage-badge">' + escapeHtml(rev.label) + '</span>';
        html += '<span class="subject-badge subject-' + escapeHtml(entry.subject) + '">' + escapeHtml(entry.subject) + '</span>';
        html += '</div>';
        html += '<button type="button" class="revision-title-btn" data-open-detail="' + escapeHtml(entry.id) + '">' +
          escapeHtml(rev.label + ' - ' + entry.topic) + '</button>';
        html += '<div class="revision-subtext">Original Study Date: ' +
          escapeHtml(DateUtils.formatDDMMYYYY(entry.studyDate)) + ' &middot; ' +
          entry.questions + ' Questions</div>';
        html += '</div>';
        html += '</div>';

        html += '<div class="revision-card-actions">';
        if (completed) {
          var doneDateStr = rev.completedDate ? DateUtils.formatDDMMYYYY(rev.completedDate) : 'Done';
          html += '<span class="rev-completion-note">Completed on ' + escapeHtml(doneDateStr) + '</span>';
          html += '<button type="button" class="btn-complete completed" data-toggle-rev="' +
            escapeHtml(entry.id) + '" data-rev-index="' + item.revisionIndex + '">&#10003; Completed</button>';
        } else {
          html += '<span class="rev-completion-note">Interval: +' + rev.intervalDays + (rev.intervalDays === 1 ? ' day' : ' days') + '</span>';
          html += '<button type="button" class="btn-complete" data-toggle-rev="' +
            escapeHtml(entry.id) + '" data-rev-index="' + item.revisionIndex + '">&#10003; Mark Completed</button>';
        }
        html += '</div>';
        html += '</article>';
      });
      html += '</div>';
      els.revisionsDueContainer.innerHTML = html;
    }

    // ---------------- Add / Edit Modal ----------------
    function populateTopicSuggestions(subject) {
      var topics = store.getTopicSuggestions(subject);
      els.topicSuggestionsList.innerHTML = topics
        .map(function (t) {
          return '<option value="' + escapeHtml(t) + '"></option>';
        })
        .join('');
    }

    function setEntryModalSubject(subject) {
      state.entryModalSubject = subject;
      var btns = els.entrySubjectPicker.querySelectorAll('.subject-option');
      btns.forEach(function (btn) {
        btn.classList.toggle('active', btn.dataset.subject === subject);
      });
      populateTopicSuggestions(subject);
    }

    function updateEntrySchedulePreview() {
      var dateISO = els.entryDateInput.value;
      if (!DateUtils.parseISO(dateISO)) {
        els.entryDateFormattedHint.textContent = '';
        els.entrySchedulePills.innerHTML = '<span class="preview-pill">Select a valid date</span>';
        return;
      }

      els.entryDateFormattedHint.textContent = DateUtils.formatDDMMYYYY(dateISO);

      var entryId = els.entryIdInput.value;
      var existing = entryId ? store.getEntryById(entryId) : null;
      var intervals = existing
        ? existing.revisions.map(function (r) { return { label: r.label, days: r.intervalDays }; })
        : store.getIntervals();

      els.entrySchedulePills.innerHTML = intervals
        .map(function (iv) {
          var due = DateUtils.addDaysISO(dateISO, iv.days);
          return (
            '<span class="preview-pill"><strong>' + escapeHtml(iv.label) + '</strong> &rarr; ' +
            escapeHtml(DateUtils.formatDDMMYYYY(due)) + '</span>'
          );
        })
        .join('');
    }

    function openAddEntryModal(defaultDateISO) {
      els.modalEntryTitle.textContent = 'Add Study Entry';
      els.btnSaveEntry.textContent = 'Save Entry';
      els.entryIdInput.value = '';
      setEntryModalSubject('Maths');
      els.entryTopicInput.value = '';
      els.entryQuestionsInput.value = '';
      els.entryDateInput.value = defaultDateISO || state.selectedDate || DateUtils.getTodayISO();
      els.entryFormError.classList.add('hidden');
      updateEntrySchedulePreview();
      openModal(els.modalEntry);
      setTimeout(function () {
        els.entryTopicInput.focus();
      }, 60);
    }

    function openEditEntryModal(entryId) {
      var entry = store.getEntryById(entryId);
      if (!entry) return;
      els.modalEntryTitle.textContent = 'Edit Study Entry';
      els.btnSaveEntry.textContent = 'Update Entry';
      els.entryIdInput.value = entry.id;
      setEntryModalSubject(entry.subject);
      els.entryTopicInput.value = entry.topic;
      els.entryQuestionsInput.value = String(entry.questions);
      els.entryDateInput.value = entry.studyDate;
      els.entryFormError.classList.add('hidden');
      updateEntrySchedulePreview();
      openModal(els.modalEntry);
    }

    // ---------------- Topic Detail Modal ----------------
    function openDetailModal(entryId) {
      state.detailEntryId = entryId;
      renderDetailModal(entryId);
      openModal(els.modalDetail);
    }

    function renderDetailModal(entryId) {
      var entry = store.getEntryById(entryId);
      if (!entry) {
        closeModal(els.modalDetail);
        return;
      }

      els.detailSubjectBadge.className = 'subject-badge subject-' + entry.subject;
      els.detailSubjectBadge.textContent = entry.subject;
      els.detailTopicTitle.textContent = entry.topic;

      var completedCount = entry.revisions.filter(function (r) { return r.completed; }).length;

      var html = '';
      html += '<div class="detail-summary-grid">';
      html += '<div class="detail-metric"><div class="detail-metric-label">Questions Studied</div><div class="detail-metric-val">' +
        entry.questions + ' Questions</div></div>';
      html += '<div class="detail-metric"><div class="detail-metric-label">Original Study Date</div><div class="detail-metric-val">' +
        escapeHtml(DateUtils.formatDDMMYYYY(entry.studyDate)) +
        ' <button type="button" class="text-btn" data-jump-date="' + escapeHtml(entry.studyDate) + '">View Day</button></div></div>';
      html += '</div>';

      html += '<div class="section-header"><div class="section-title-group"><h3 class="section-title">Revision Progress</h3>' +
        '<span class="section-count">' + completedCount + ' / ' + entry.revisions.length + '</span></div></div>';

      html += '<div class="detail-revisions-list">';
      entry.revisions.forEach(function (rev, idx) {
        html += '<div class="detail-rev-row">';
        html += '<div class="detail-rev-left">';
        html += '<div class="detail-rev-head">';
        html += '<span>' + escapeHtml(rev.label) + '</span>';
        html += '<span class="mini-progress-pill">+' + rev.intervalDays + 'd</span>';
        html += '<span>' + (rev.completed ? '&#10003;' : 'Pending') + '</span>';
        html += '</div>';
        html += '<div class="detail-rev-date">Scheduled: ' + escapeHtml(DateUtils.formatDDMMYYYY(rev.dueDate));
        if (rev.completed && rev.completedDate) {
          html += ' &middot; Completed: ' + escapeHtml(DateUtils.formatDDMMYYYY(rev.completedDate));
        }
        html += '</div>';
        html += '</div>';

        html += '<button type="button" class="btn-complete ' + (rev.completed ? 'completed' : '') +
          '" data-toggle-rev="' + escapeHtml(entry.id) + '" data-rev-index="' + idx + '">' +
          (rev.completed ? '&#10003; Completed' : '&#10003; Mark Completed') + '</button>';
        html += '</div>';
      });
      html += '</div>';

      els.detailModalBody.innerHTML = html;
    }

    // ---------------- Monthly Calendar Modal ----------------
    function openCalendarModal() {
      var parsed = DateUtils.parseISO(state.selectedDate);
      if (parsed) {
        state.calendarYear = parsed.year;
        state.calendarMonth = parsed.month;
      }
      renderCalendarModal();
      openModal(els.modalCalendar);
    }

    function renderCalendarModal() {
      var year = state.calendarYear;
      var month = state.calendarMonth;
      var todayISO = DateUtils.getTodayISO();
      var activityMap = store.getDateActivityMap();

      els.calendarMonthTitle.textContent = DateUtils.MONTH_NAMES_FULL[month - 1] + ' ' + year;
      var cells = DateUtils.getMonthGrid(year, month);

      var html = '';
      cells.forEach(function (iso) {
        if (!iso) {
          html += '<div class="cal-cell empty"></div>';
          return;
        }
        var dayNum = parseInt(iso.slice(8, 10), 10);
        var cls = ['cal-cell'];
        if (iso === todayISO) cls.push('is-today');
        if (iso === state.selectedDate) cls.push('is-selected');

        var act = activityMap[iso];
        var dots = '';
        if (act) {
          if (act.studyCount > 0) dots += '<i class="dot dot-study"></i>';
          if (act.duePending > 0) dots += '<i class="dot dot-pending"></i>';
          else if (act.dueCompleted > 0) dots += '<i class="dot dot-done"></i>';
        }

        html += '<button type="button" class="' + cls.join(' ') + '" data-cal-date="' + iso + '">';
        html += '<span>' + dayNum + '</span>';
        html += '<span class="cal-dots">' + dots + '</span>';
        html += '</button>';
      });
      els.calendarGrid.innerHTML = html;
    }

    function shiftCalendarMonth(delta) {
      var m = state.calendarMonth + delta;
      var y = state.calendarYear;
      if (m < 1) {
        m = 12;
        y -= 1;
      } else if (m > 12) {
        m = 1;
        y += 1;
      }
      state.calendarMonth = m;
      state.calendarYear = y;
      renderCalendarModal();
    }

    // ---------------- Go To Date Modal (Day / Month / Year) ----------------
    function populateGotoSelectors(targetISO) {
      var parsed = DateUtils.parseISO(targetISO) || DateUtils.parseISO(DateUtils.getTodayISO());
      var currentYear = new Date().getFullYear();
      var minYear = Math.min(2020, parsed.year - 2);
      var maxYear = Math.max(currentYear + 5, parsed.year + 2);

      var yearHtml = '';
      for (var y = minYear; y <= maxYear; y++) {
        yearHtml += '<option value="' + y + '"' + (y === parsed.year ? ' selected' : '') + '>' + y + '</option>';
      }
      els.gotoYearSelect.innerHTML = yearHtml;

      var monthHtml = '';
      for (var m = 1; m <= 12; m++) {
        monthHtml += '<option value="' + m + '"' + (m === parsed.month ? ' selected' : '') + '>' +
          DateUtils.MONTH_NAMES_SHORT[m - 1] + ' (' + DateUtils.pad2(m) + ')</option>';
      }
      els.gotoMonthSelect.innerHTML = monthHtml;

      refreshGotoDayOptions(parsed.day);
    }

    function refreshGotoDayOptions(preferredDay) {
      var y = parseInt(els.gotoYearSelect.value, 10);
      var m = parseInt(els.gotoMonthSelect.value, 10);
      var maxDays = DateUtils.daysInMonth(y, m);
      var chosen = Math.min(preferredDay || parseInt(els.gotoDaySelect.value, 10) || 1, maxDays);

      var dayHtml = '';
      for (var d = 1; d <= maxDays; d++) {
        dayHtml += '<option value="' + d + '"' + (d === chosen ? ' selected' : '') + '>' + DateUtils.pad2(d) + '</option>';
      }
      els.gotoDaySelect.innerHTML = dayHtml;
    }

    function openGotoDateModal() {
      populateGotoSelectors(state.selectedDate);
      openModal(els.modalGotoDate);
    }

    // ---------------- Search View ----------------
    function renderSearch() {
      els.btnClearSearchQuery.classList.toggle('hidden', !state.searchQuery);
      els.btnClearSearchDate.classList.toggle('hidden', !state.searchDateISO);

      var results = store.searchEntries({
        query: state.searchQuery,
        subject: state.searchSubject,
        dateISO: state.searchDateISO
      });

      els.searchResultsCount.textContent =
        results.length === 1 ? '1 topic found' : results.length + ' topics found';

      if (results.length === 0) {
        els.searchResultsContainer.innerHTML =
          '<div class="empty-box">No matching study entries found. Try another topic, subject, or date (DD-MM-YYYY).</div>';
        return;
      }

      var html = '';
      results.forEach(function (entry) {
        html += '<article class="entry-card" data-open-detail="' + escapeHtml(entry.id) + '">';
        html += '<div class="entry-card-top">';
        html += '<div>';
        html += '<span class="subject-badge subject-' + escapeHtml(entry.subject) + '">' + escapeHtml(entry.subject) + '</span>';
        html += '<h3 class="entry-card-title">' + escapeHtml(entry.topic) + '</h3>';
        html += '<div class="entry-card-sub">' + entry.questions + ' Questions &middot; Studied: ' +
          escapeHtml(DateUtils.formatDDMMYYYY(entry.studyDate)) + '</div>';
        html += '</div>';
        html += '<button type="button" class="text-btn" data-jump-date="' + escapeHtml(entry.studyDate) + '">Timeline &rarr;</button>';
        html += '</div>';

        html += '<div class="rev-mini-strip">';
        entry.revisions.forEach(function (rev) {
          html += '<span class="rev-mini-pill ' + (rev.completed ? 'done' : '') + '">' +
            escapeHtml(rev.label) + ' ' + (rev.completed ? '&#10003;' : 'Pending') + '</span>';
        });
        html += '</div>';
        html += '</article>';
      });

      els.searchResultsContainer.innerHTML = html;
    }

    // ---------------- Statistics View ----------------
    function renderStats() {
      var stats = store.getStats(DateUtils.getTodayISO());
      var html = '';

      html += '<div class="stats-grid">';
      html += '<div class="stat-card"><div class="stat-value">' + stats.totalTopics + '</div>' +
        '<div class="stat-label">Total Topics Studied</div></div>';
      html += '<div class="stat-card"><div class="stat-value">' + stats.totalQuestions + '</div>' +
        '<div class="stat-label">Total Questions Solved</div></div>';
      html += '<div class="stat-card"><div class="stat-value">' + stats.totalRevisionsCompleted + '</div>' +
        '<div class="stat-label">Revisions Completed</div></div>';
      html += '<div class="stat-card"><div class="stat-value">' + stats.totalRevisionsPending + '</div>' +
        '<div class="stat-label">Pending Revisions</div>' +
        '<div class="stat-sub">Today: ' + stats.dueTodayPending + ' &middot; Overdue: ' + stats.overduePending + '</div></div>';
      html += '</div>';

      html += '<div class="section-header"><h2 class="section-title">Subject-wise Breakdown</h2></div>';
      html += '<div class="subject-stats-list">';
      stats.bySubject.forEach(function (row) {
        var pct = row.revisionsTotal > 0
          ? Math.round((row.revisionsCompleted / row.revisionsTotal) * 100)
          : 0;
        html += '<div class="subject-stat-card">';
        html += '<div class="subject-stat-top">';
        html += '<span class="subject-badge subject-' + escapeHtml(row.subject) + '">' + escapeHtml(row.subject) + '</span>';
        html += '<span class="section-meta">' + row.revisionsCompleted + '/' + row.revisionsTotal + ' revisions (' + pct + '%)</span>';
        html += '</div>';
        html += '<div class="subject-stat-metrics">';
        html += '<span><strong>' + row.topicsCount + '</strong> Topics</span>';
        html += '<span><strong>' + row.questionsCount + '</strong> Questions</span>';
        html += '<span><strong>' + row.revisionsPending + '</strong> Pending</span>';
        html += '</div>';
        html += '<div class="progress-track"><div class="progress-fill" style="width:' + pct + '%"></div></div>';
        html += '</div>';
      });
      html += '</div>';

      els.statsContainer.innerHTML = html;
    }

    // ---------------- Settings View ----------------
    function renderSettings() {
      var intervals = store.getIntervals();
      els.intervalsInputsGrid.innerHTML = intervals
        .map(function (iv, idx) {
          return (
            '<div class="interval-field">' +
            '<label for="interval-input-' + idx + '">' + escapeHtml(iv.label) + '</label>' +
            '<input type="number" min="1" max="3650" inputmode="numeric" id="interval-input-' + idx +
            '" data-interval-index="' + idx + '" value="' + iv.days + '" required />' +
            '<span class="interval-unit">days</span>' +
            '</div>'
          );
        })
        .join('');
    }

    // ---------------- Confirmation Modal ----------------
    function openConfirmModal(title, message, okLabel, onConfirm) {
      els.confirmTitle.textContent = title;
      els.confirmMessage.textContent = message;
      els.btnConfirmOk.textContent = okLabel || 'Confirm';
      state.confirmAction = onConfirm;
      openModal(els.modalConfirm);
    }

    // ---------------- Event Binding ----------------
    function bindEvents() {
      // Bottom Nav
      els.navItems.forEach(function (btn) {
        btn.addEventListener('click', function () {
          switchView(btn.dataset.view);
        });
      });

      // Header Date Actions
      els.btnJumpToday.addEventListener('click', function () {
        setSelectedDate(DateUtils.getTodayISO());
      });
      els.btnOpenCalendar.addEventListener('click', openCalendarModal);
      els.btnGoToDate.addEventListener('click', openGotoDateModal);
      els.btnCenterDate.addEventListener('click', openGotoDateModal);

      // Day arrows
      els.btnPrevDay.addEventListener('click', function () {
        shiftSelectedDate(-1);
      });
      els.btnNextDay.addEventListener('click', function () {
        shiftSelectedDate(1);
      });

      // Touch Swipe on Timeline
      var touchStartX = 0;
      var touchStartY = 0;
      var touchTracking = false;

      els.timelineSwipeArea.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1) return;
        touchStartX = e.touches[0].clientX;
        touchStartY = e.touches[0].clientY;
        touchTracking = true;
      }, { passive: true });

      els.timelineSwipeArea.addEventListener('touchend', function (e) {
        if (!touchTracking || e.changedTouches.length !== 1) return;
        touchTracking = false;
        var dx = e.changedTouches[0].clientX - touchStartX;
        var dy = e.changedTouches[0].clientY - touchStartY;
        if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.35) {
          if (dx < 0) {
            shiftSelectedDate(1); // Swipe left -> next day
          } else {
            shiftSelectedDate(-1); // Swipe right -> previous day
          }
        }
      }, { passive: true });

      // Add Study Entry Triggers
      els.btnFabAdd.addEventListener('click', function () {
        openAddEntryModal(state.selectedDate);
      });
      els.btnAddForDay.addEventListener('click', function () {
        openAddEntryModal(state.selectedDate);
      });

      // Entry Modal Subject Picker
      els.entrySubjectPicker.addEventListener('click', function (e) {
        var btn = e.target.closest('.subject-option');
        if (!btn) return;
        setEntryModalSubject(btn.dataset.subject);
      });

      els.entryDateInput.addEventListener('input', updateEntrySchedulePreview);
      els.entryDateInput.addEventListener('change', updateEntrySchedulePreview);

      // Entry Form Submit
      els.entryForm.addEventListener('submit', function (e) {
        e.preventDefault();
        els.entryFormError.classList.add('hidden');

        var entryId = els.entryIdInput.value;
        var payload = {
          subject: state.entryModalSubject,
          topic: els.entryTopicInput.value,
          questions: els.entryQuestionsInput.value,
          studyDate: els.entryDateInput.value
        };

        try {
          if (entryId) {
            store.updateEntry(entryId, payload);
            showToast('Study entry updated');
          } else {
            store.addEntry(payload);
            state.selectedDate = payload.studyDate;
            showToast('Study entry saved & 7 revisions scheduled');
          }
          closeModal(els.modalEntry);
          renderActiveView();
        } catch (err) {
          els.entryFormError.textContent = err.message || 'Could not save entry.';
          els.entryFormError.classList.remove('hidden');
        }
      });

      // Delegated clicks across main content and detail modal
      document.addEventListener('click', function (e) {
        // Close modal buttons
        var closeBtn = e.target.closest('[data-close-modal]');
        if (closeBtn) {
          var targetId = closeBtn.getAttribute('data-close-modal');
          var targetModal = document.getElementById(targetId);
          if (targetModal) closeModal(targetModal);
          return;
        }

        // Backdrop click closes modal
        if (e.target.classList && e.target.classList.contains('modal-backdrop')) {
          closeModal(e.target);
          return;
        }

        // Toggle Revision Completion
        var toggleBtn = e.target.closest('[data-toggle-rev]');
        if (toggleBtn) {
          e.stopPropagation();
          var entryId = toggleBtn.getAttribute('data-toggle-rev');
          var revIndex = parseInt(toggleBtn.getAttribute('data-rev-index'), 10);
          try {
            var updatedRev = store.toggleRevision(entryId, revIndex);
            showToast(updatedRev.completed ? updatedRev.label + ' marked completed' : updatedRev.label + ' marked pending');
          } catch (err) {
            showToast(err.message);
          }
          return;
        }

        // Jump to Date in Timeline
        var jumpBtn = e.target.closest('[data-jump-date]');
        if (jumpBtn) {
          e.stopPropagation();
          var targetDate = jumpBtn.getAttribute('data-jump-date');
          closeModal(els.modalDetail);
          setSelectedDate(targetDate);
          return;
        }

        // Open Topic Detail
        var detailTrigger = e.target.closest('[data-open-detail]');
        if (detailTrigger) {
          var id = detailTrigger.getAttribute('data-open-detail');
          openDetailModal(id);
          return;
        }

        // Calendar Date Pick
        var calCell = e.target.closest('[data-cal-date]');
        if (calCell) {
          var iso = calCell.getAttribute('data-cal-date');
          closeModal(els.modalCalendar);
          setSelectedDate(iso);
        }
      });

      // Detail Modal Edit & Delete
      els.btnDetailEdit.addEventListener('click', function () {
        if (!state.detailEntryId) return;
        var id = state.detailEntryId;
        closeModal(els.modalDetail);
        openEditEntryModal(id);
      });

      els.btnDetailDelete.addEventListener('click', function () {
        if (!state.detailEntryId) return;
        var entry = store.getEntryById(state.detailEntryId);
        if (!entry) return;
        openConfirmModal(
          'Delete Study Entry',
          'Delete "' + entry.topic + '" (' + entry.subject + ', ' + DateUtils.formatDDMMYYYY(entry.studyDate) + ')? All its revision records will be permanently removed.',
          'Delete Entry',
          function () {
            store.deleteEntry(entry.id);
            state.detailEntryId = null;
            closeModal(els.modalDetail);
            showToast('Study entry deleted');
          }
        );
      });

      // Calendar Controls
      els.btnCalPrevMonth.addEventListener('click', function () {
        shiftCalendarMonth(-1);
      });
      els.btnCalNextMonth.addEventListener('click', function () {
        shiftCalendarMonth(1);
      });
      els.btnCalToday.addEventListener('click', function () {
        closeModal(els.modalCalendar);
        setSelectedDate(DateUtils.getTodayISO());
      });

      // Go To Date Modal Controls
      els.gotoMonthSelect.addEventListener('change', function () {
        refreshGotoDayOptions();
      });
      els.gotoYearSelect.addEventListener('change', function () {
        refreshGotoDayOptions();
      });
      els.btnGotoToday.addEventListener('click', function () {
        closeModal(els.modalGotoDate);
        setSelectedDate(DateUtils.getTodayISO());
      });
      els.gotoDateForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var y = parseInt(els.gotoYearSelect.value, 10);
        var m = parseInt(els.gotoMonthSelect.value, 10);
        var d = parseInt(els.gotoDaySelect.value, 10);
        var iso = DateUtils.toISO(y, m, d);
        if (DateUtils.parseISO(iso)) {
          closeModal(els.modalGotoDate);
          setSelectedDate(iso);
        }
      });

      // Confirmation Ok
      els.btnConfirmOk.addEventListener('click', function () {
        var fn = state.confirmAction;
        state.confirmAction = null;
        closeModal(els.modalConfirm);
        if (typeof fn === 'function') fn();
      });

      // Search Controls
      els.searchQueryInput.addEventListener('input', function () {
        state.searchQuery = els.searchQueryInput.value;
        renderSearch();
      });
      els.btnClearSearchQuery.addEventListener('click', function () {
        state.searchQuery = '';
        els.searchQueryInput.value = '';
        renderSearch();
      });
      els.searchSubjectChips.addEventListener('click', function (e) {
        var chip = e.target.closest('.chip');
        if (!chip) return;
        state.searchSubject = chip.dataset.subject;
        els.searchSubjectChips.querySelectorAll('.chip').forEach(function (c) {
          c.classList.toggle('active', c === chip);
        });
        renderSearch();
      });
      els.searchDateInput.addEventListener('change', function () {
        state.searchDateISO = els.searchDateInput.value;
        renderSearch();
      });
      els.btnClearSearchDate.addEventListener('click', function () {
        state.searchDateISO = '';
        els.searchDateInput.value = '';
        renderSearch();
      });

      // Settings Controls
      els.intervalsForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var inputs = els.intervalsInputsGrid.querySelectorAll('input[data-interval-index]');
        var values = Array.prototype.map.call(inputs, function (inp) {
          return parseInt(inp.value, 10);
        });
        var applyExisting = els.chkApplyExistingPending.checked;
        try {
          store.updateIntervals(values, applyExisting);
          showToast('Revision intervals saved');
          renderSettings();
        } catch (err) {
          showToast(err.message);
        }
      });

      els.btnResetIntervals.addEventListener('click', function () {
        var applyExisting = els.chkApplyExistingPending.checked;
        store.resetIntervalsToDefault(applyExisting);
        renderSettings();
        showToast('Intervals reset to default (1, 3, 7, 15, 30, 60, 120)');
      });

      els.btnExportData.addEventListener('click', function () {
        var json = store.exportData();
        var blob = new Blob([json], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'ssc-revision-backup-' + DateUtils.getTodayISO() + '.json';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Backup exported');
      });

      els.inputImportData.addEventListener('change', function () {
        var file = els.inputImportData.files && els.inputImportData.files[0];
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            store.importData(reader.result);
            renderActiveView();
            showToast('Backup restored successfully');
          } catch (err) {
            showToast(err.message || 'Invalid JSON backup');
          }
          els.inputImportData.value = '';
        };
        reader.readAsText(file);
      });

      els.btnClearAllData.addEventListener('click', function () {
        openConfirmModal(
          'Clear All Study Data',
          'This will permanently erase all study entries and reset intervals to defaults. Export a backup first if needed.',
          'Clear All',
          function () {
            store.clearAllData();
            renderActiveView();
            showToast('All study data cleared');
          }
        );
      });

      // Keyboard shortcuts (Escape closes modals, Left/Right arrows navigate days on Timeline)
      document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && isAnyModalOpen()) {
          closeAllModals();
          return;
        }
        if (state.activeView !== 'timeline' || isAnyModalOpen()) return;
        var tag = document.activeElement && document.activeElement.tagName;
        if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

        if (e.key === 'ArrowLeft') {
          shiftSelectedDate(-1);
        } else if (e.key === 'ArrowRight') {
          shiftSelectedDate(1);
        }
      });

      store.subscribe(function () {
        renderActiveView();
      });
    }

    function init() {
      bindEvents();
      switchView('timeline');
    }

    return {
      init: init,
      setSelectedDate: setSelectedDate,
      switchView: switchView
    };
  }

  global.SSCUIFactory = {
    createUI: createUI
  };
})(window);
