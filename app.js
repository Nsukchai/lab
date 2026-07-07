// AuraLab Application Controller
// Orchestrates view switching, DOM rendering, form validation, and DB calls

document.addEventListener('DOMContentLoaded', () => {
  // Navigation elements
  const menuItems = document.querySelectorAll('.menu-item');
  const views = document.querySelectorAll('.view-section');
  const viewTitle = document.getElementById('view-title');
  const viewSubtitle = document.getElementById('view-subtitle');
  const roleDisplay = document.getElementById('role-display');

  // Stats elements
  const statTotal = document.getElementById('stat-total');
  const statProcessing = document.getElementById('stat-processing');
  const statCompleted = document.getElementById('stat-completed');
  const statRejected = document.getElementById('stat-rejected');

  // Queue badges
  const virologyBadge = document.getElementById('virology-badge');
  const immunologyBadge = document.getElementById('immunology-badge');
  const reviewBadge = document.getElementById('review-badge');

  // Live board and load indicators
  const workflowBoard = document.getElementById('workflow-board');
  const virologyLoadText = document.getElementById('virology-load-text');
  const virologyProgressBar = document.getElementById('virology-progress-bar');
  const immunologyLoadText = document.getElementById('immunology-load-text');
  const immunologyProgressBar = document.getElementById('immunology-progress-bar');
  const reviewLoadText = document.getElementById('review-load-text');
  const reviewProgressBar = document.getElementById('review-progress-bar');

  // Database View elements
  const dbTableBody = document.getElementById('db-table-body');
  const dbSearchInput = document.getElementById('db-search-input');
  const dbFilterStatus = document.getElementById('db-filter-status');

  // Intake Form elements
  const intakeForm = document.getElementById('intake-form');
  const intakeClearBtn = document.getElementById('intake-clear-btn');

  // Virology Workbench elements
  const virologyQueueList = document.getElementById('virology-queue-list');
  const virologyDetailPanel = document.getElementById('virology-detail-panel');
  const virologySearch = document.getElementById('virology-search');

  // Immunology Workbench elements
  const immunologyQueueList = document.getElementById('immunology-queue-list');
  const immunologyDetailPanel = document.getElementById('immunology-detail-panel');
  const immunologySearch = document.getElementById('immunology-search');

  // Review Workbench elements
  const reviewQueueList = document.getElementById('review-queue-list');
  const reviewDetailPanel = document.getElementById('review-detail-panel');
  const reviewSearch = document.getElementById('review-search');

  // Reset Database Button
  const resetDbBtn = document.getElementById('reset-db-btn');

  // Role Permissions mapping
  const ROLE_PERMISSIONS = {
    coordinator: ['dashboard', 'search', 'intake', 'virology', 'immunology', 'review'],
    virologist: ['dashboard', 'search', 'virology'],
    serologist: ['dashboard', 'search', 'immunology'],
    pathologist: ['dashboard', 'search', 'review']
  };

  // State
  let currentRole = localStorage.getItem('lab_workflow_role') || 'coordinator';
  let activeVirologySpecimenId = null;
  let activeImmunologySpecimenId = null;
  let activeReviewSpecimenId = null;
  let resampleParentId = null;

  // Escape user-supplied text before injecting into innerHTML to prevent stored XSS.
  const escapeHtml = (val) => {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  };

  // ---- Draggable segmented toggles (theme + simulation), ported pattern ----
  // Keep every [data-drag-control] handle aligned with its active button
  const syncSegHandles = () => {
    document.querySelectorAll('[data-drag-control]').forEach(seg => {
      const buttons = seg.querySelectorAll('.seg-btn');
      if (buttons.length !== 2) return;
      const activeIndex = buttons[0].classList.contains('active') ? 0 : 1;
      const handleWidth = seg.offsetWidth / 2 - 3;
      seg.style.setProperty('--handle-offset', (activeIndex * handleWidth) + 'px');
    });
  };

  const initSegDrag = () => {
    document.querySelectorAll('[data-drag-control]').forEach(seg => {
      const buttons = seg.querySelectorAll('.seg-btn');
      if (buttons.length !== 2) return;
      let handleWidth = seg.offsetWidth / 2 - 3;
      let isDragging = false;
      let currentOffset = 0;

      const onMove = (e) => {
        if (!isDragging) return;
        e.preventDefault();
        const clientX = e.clientX || (e.touches && e.touches[0].clientX);
        if (clientX === undefined) return;
        const rect = seg.getBoundingClientRect();
        const rawOffset = (clientX - rect.left) - handleWidth / 2;
        if (rawOffset < 0) currentOffset = rawOffset * 0.35;
        else if (rawOffset > handleWidth) currentOffset = handleWidth + (rawOffset - handleWidth) * 0.35;
        else currentOffset = rawOffset;
        const centerOffset = rawOffset - handleWidth / 2;
        const dragPercent = Math.min(Math.abs(centerOffset) / (handleWidth / 2), 1);
        seg.style.setProperty('--handle-origin', centerOffset >= 0 ? 'left center' : 'right center');
        seg.style.setProperty('--handle-scale-x', 1 + dragPercent * 0.22);
        seg.style.setProperty('--handle-offset', currentOffset + 'px');
      };

      const onEnd = () => {
        if (!isDragging) return;
        isDragging = false;
        seg.classList.remove('dragging');
        seg.style.setProperty('--handle-scale-x', '1');
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('touchmove', onMove);
        document.removeEventListener('mouseup', onEnd);
        document.removeEventListener('touchend', onEnd);
        const targetIndex = currentOffset > handleWidth / 2 ? 1 : 0;
        const activeIndex = buttons[0].classList.contains('active') ? 0 : 1;
        if (targetIndex !== activeIndex) buttons[targetIndex].click();
        else seg.style.setProperty('--handle-offset', (activeIndex * handleWidth) + 'px');
      };

      const onStart = (e) => {
        e.preventDefault();
        isDragging = true;
        handleWidth = seg.offsetWidth / 2 - 3;
        seg.classList.add('dragging');
        const rect = seg.getBoundingClientRect();
        const clientX = e.clientX || (e.touches && e.touches[0].clientX);
        currentOffset = Math.max(0, Math.min(handleWidth, (clientX - rect.left) - handleWidth / 2));
        seg.style.setProperty('--handle-offset', currentOffset + 'px');
        document.addEventListener('mousemove', onMove, { passive: false });
        document.addEventListener('touchmove', onMove, { passive: false });
        document.addEventListener('mouseup', onEnd);
        document.addEventListener('touchend', onEnd);
      };

      seg.addEventListener('mousedown', onStart);
      seg.addEventListener('touchstart', onStart, { passive: false });
    });

    syncSegHandles();
    setTimeout(() => {
      document.querySelectorAll('[data-drag-control]').forEach(seg => seg.classList.add('seg-ready'));
    }, 50);
    window.addEventListener('resize', syncSegHandles);
  };

  // Theme selection (Light / Dark)
  const applyTheme = (theme) => {
    const t = theme === 'light' ? 'light' : 'dark';
    document.body.classList.toggle('light-theme', t === 'light');
    localStorage.setItem('lab_workflow_theme', t);
    document.querySelectorAll('[data-theme-choice]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.themeChoice === t);
    });
    syncSegHandles();
  };

  document.querySelectorAll('[data-theme-choice]').forEach(btn => {
    btn.addEventListener('click', () => applyTheme(btn.dataset.themeChoice));
  });

  applyTheme(localStorage.getItem('lab_workflow_theme') || 'dark');
  initSegDrag();

  // Role Selector Logic
  const roleSelect = document.getElementById('role-select');
  roleSelect.value = currentRole;

  const updateRoleNavigation = () => {
    menuItems.forEach(item => {
      const targetView = item.getAttribute('data-view');
      const allowed = ROLE_PERMISSIONS[currentRole] || [];
      
      if (targetView !== 'dashboard' && targetView !== 'search' && !allowed.includes(targetView)) {
        item.classList.add('locked');
      } else {
        item.classList.remove('locked');
      }
    });
  };

  updateRoleNavigation();

  roleSelect.addEventListener('change', (e) => {
    currentRole = e.target.value;
    localStorage.setItem('lab_workflow_role', currentRole);
    updateRoleNavigation();
    showToast(`Simulated role credentials changed to: ${roleSelect.options[roleSelect.selectedIndex].text}`, 'success');
    
    // Refresh current view if unauthorized
    const activeItem = document.querySelector('.menu-item.active');
    if (activeItem) {
      const currentView = activeItem.getAttribute('data-view');
      switchView(currentView);
    }
  });

  // Access Denied return button
  document.getElementById('denied-return-btn').addEventListener('click', () => {
    switchView('dashboard');
  });

  // Dictionary of human-readable test names
  const TEST_NAMES = {
    influenza: 'Influenza RT-PCR',
    resp_panel: 'Respiratory Virus Panel',
    norovirus: 'Norovirus GI/GII',
    arbovirus: 'Arbovirus Panel',
    dengue: 'Dengue Virus',
    orthopox: 'Orthopox Panel',
    mers_cov: 'MERS-CoV',
    other: 'Other Virology',
    hep_b: 'Hepatitis B Surface Antigen (HBsAg)',
    hep_b_imm: 'Hepatitis B Immunization Status',
    hep_c: 'Hepatitis C Antibody (Anti-HCV)',
    rubella: 'Rubella IgG Antibody Titer',
    mumps: 'Mumps IgG Antibody Titer'
  };

  // Helper mapping values for sidebar header update
  const VIEW_META = {
    dashboard: {
      title: 'Dashboard',
      subtitle: '',
      role: 'Central Coordinator'
    },
    search: {
      title: 'Database',
      subtitle: '',
      role: 'Records Registrar'
    },
    intake: {
      title: 'Specimen Intake',
      subtitle: 'Register new specimens and trigger dynamic routing paths',
      role: 'Admissions Desk'
    },
    virology: {
      title: 'Virology Laboratory Division',
      subtitle: 'Polymerase Chain Reaction (PCR) and viral culture diagnostics',
      role: 'Virologist'
    },
    immunology: {
      title: 'Immunology & Serology Division',
      subtitle: 'Antibody titers, antigen detection and immune profiles',
      role: 'Serologist'
    },
    review: {
      title: 'Pathologist Review & Sign-Off',
      subtitle: 'Clinical report verification, diagnosis validation, and final dispatch',
      role: 'Chief Pathologist'
    }
  };

  // Set default dates to today for intake form
  const setTodayDates = () => {
    const today = new Date().toISOString().slice(0, 10);
    document.getElementById('specimen-date-collect').value = today;
    document.getElementById('specimen-tube-exp').value = new Date(Date.now() + 365*24*60*60*1000).toISOString().slice(0, 10); // +1 year
  };
  setTodayDates();

  // Show customized Toast notifications
  const showToast = (message, type = 'success') => {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast ${type === 'error' ? 'error' : ''}`;
    
    // Icon based on type
    const icon = type === 'success' ? 
      `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>` :
      `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>`;

    toast.innerHTML = `${icon} <span>${message}</span>`;
    container.appendChild(toast);

    // Auto remove
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-20px)';
      toast.style.transition = 'all 0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  };

  // View Switcher Router with Role Enforcement
  const switchView = (targetView) => {
    const allowed = ROLE_PERMISSIONS[currentRole] || [];
    const deniedContainer = document.getElementById('access-denied-view-container');

    if (targetView !== 'dashboard' && targetView !== 'search' && !allowed.includes(targetView)) {
      // Hide all standard views
      views.forEach(view => view.classList.remove('active'));
      
      // Display Denied Station Screen
      deniedContainer.style.display = 'block';
      document.getElementById('denied-role-name').textContent = roleSelect.options[roleSelect.selectedIndex].text;
      
      menuItems.forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('data-view') === targetView) {
          item.classList.add('active');
        }
      });
      
      viewTitle.textContent = 'Access Restricted';
      viewSubtitle.textContent = 'Credentials verification failed for this laboratory station';
      viewSubtitle.style.display = 'block';
      const exportBtnDenied = document.getElementById('export-open-btn');
      if (exportBtnDenied) exportBtnDenied.style.display = 'none';
      return;
    }

    deniedContainer.style.display = 'none';

    views.forEach(view => {
      view.classList.remove('active');
    });
    
    const targetElement = document.getElementById(`${targetView}-view`);
    if (targetElement) {
      targetElement.classList.add('active');
    }

    // Update active tab styling
    menuItems.forEach(item => {
      item.classList.remove('active');
      if (item.getAttribute('data-view') === targetView) {
        item.classList.add('active');
      }
    });

    // Update Header Metadata
    const meta = VIEW_META[targetView];
    if (meta) {
      viewTitle.textContent = meta.title;
      viewSubtitle.textContent = meta.subtitle;
      viewSubtitle.style.display = meta.subtitle ? 'block' : 'none';
      roleDisplay.textContent = roleSelect.options[roleSelect.selectedIndex].text;
    }

    // Export button is only relevant on the Database view
    const exportOpenBtn = document.getElementById('export-open-btn');
    if (exportOpenBtn) exportOpenBtn.style.display = (targetView === 'search') ? 'inline-flex' : 'none';

    // Refresh targeted view data
    refreshViewData(targetView);
  };

  // Attach navigation listeners
  menuItems.forEach(item => {
    item.addEventListener('click', (e) => {
      const targetView = item.getAttribute('data-view');
      const allowed = ROLE_PERMISSIONS[currentRole] || [];
      
      if (targetView !== 'dashboard' && targetView !== 'search' && !allowed.includes(targetView)) {
        const requiredRoleName = targetView === 'intake' ? 'Central Coordinator' : 
                                 targetView === 'virology' ? 'Virologist' : 
                                 targetView === 'immunology' ? 'Serologist' : 'Chief Pathologist';
        showToast(`Access Restricted: Station requires '${requiredRoleName}' credentials.`, 'error');
        return;
      }
      switchView(targetView);
    });
  });

  // Central refresh dispatcher
  const refreshViewData = (viewName) => {
    updateBadgesAndKPIs();
    
    switch (viewName) {
      case 'dashboard':
        renderDashboard();
        break;
      case 'search':
        renderDatabaseTable();
        break;
      case 'virology':
        renderVirologyQueue();
        break;
      case 'immunology':
        renderImmunologyQueue();
        break;
      case 'review':
        renderReviewQueue();
        break;
      case 'intake':
        setTodayDates();
        break;
    }
  };

  // Update Sidebar badges and top statistics
  const updateBadgesAndKPIs = () => {
    const specimens = window.db.getSpecimens();
    
    // KPI calculations
    const total = specimens.length;
    const processing = specimens.filter(s => s.status === 'Processing').length;
    const completed = specimens.filter(s => s.status === 'Finalized').length;
    const rejected = specimens.filter(s => s.status === 'Rejected').length;

    statTotal.textContent = total;
    statProcessing.textContent = processing;
    statCompleted.textContent = completed;
    statRejected.textContent = rejected;

    // Badge calculation
    const virologyPending = specimens.filter(s => s.virologyStatus === 'Pending' || s.virologyStatus === 'In Progress').length;
    const immunologyPending = specimens.filter(s => s.immunologyStatus === 'Pending' || s.immunologyStatus === 'In Progress').length;
    const reviewPending = specimens.filter(s => s.status === 'In Review').length;

    // Set Virology Badge
    if (virologyPending > 0) {
      virologyBadge.textContent = virologyPending;
      virologyBadge.style.display = 'inline-block';
    } else {
      virologyBadge.style.display = 'none';
    }

    // Set Immunology Badge
    if (immunologyPending > 0) {
      immunologyBadge.textContent = immunologyPending;
      immunologyBadge.style.display = 'inline-block';
    } else {
      immunologyBadge.style.display = 'none';
    }

    // Set Pathologist Badge
    if (reviewPending > 0) {
      reviewBadge.textContent = reviewPending;
      reviewBadge.style.display = 'inline-block';
    } else {
      reviewBadge.style.display = 'none';
    }

    // Calculate Department Load Percentages
    const maxBarCapacity = Math.max(total, 5); // Prevents division by zero
    
    virologyLoadText.textContent = `${virologyPending} sample${virologyPending === 1 ? '' : 's'}`;
    virologyProgressBar.style.width = `${(virologyPending / maxBarCapacity) * 100}%`;

    immunologyLoadText.textContent = `${immunologyPending} sample${immunologyPending === 1 ? '' : 's'}`;
    immunologyProgressBar.style.width = `${(immunologyPending / maxBarCapacity) * 100}%`;

    reviewLoadText.textContent = `${reviewPending} report${reviewPending === 1 ? '' : 's'}`;
    reviewProgressBar.style.width = `${(reviewPending / maxBarCapacity) * 100}%`;
  };

  // RENDER: DASHBOARD VIEW
  const renderDashboard = () => {
    // Status Board shows only specimens actively In Progress
    const inProgress = window.db.getSpecimens().filter(s => s.status === 'Processing');
    workflowBoard.innerHTML = '';

    if (inProgress.length === 0) {
      workflowBoard.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--text-muted);">
          No specimens in progress.
        </div>`;
      return;
    }

    inProgress.forEach(specimen => {
      const row = document.createElement('div');
      row.className = 'specimen-workflow-row';

      // Check if Virology/Immunology tests exist
      const virologyRequested = specimen.virologyStatus !== 'Not Required';
      const immunologyRequested = specimen.immunologyStatus !== 'Not Required';

      // Assemble dynamic visual workflow stepper
      const stepIntakeClass = 'completed'; // Intake is always done
      
      let stepVirologyClass = '';
      if (virologyRequested) {
        if (specimen.virologyStatus === 'Completed') stepVirologyClass = 'completed';
        else if (specimen.virologyStatus === 'In Progress' || specimen.virologyStatus === 'Pending') stepVirologyClass = 'active';
      }
      
      let stepImmunologyClass = '';
      if (immunologyRequested) {
        if (specimen.immunologyStatus === 'Completed') stepImmunologyClass = 'completed';
        else if (specimen.immunologyStatus === 'In Progress' || specimen.immunologyStatus === 'Pending') stepImmunologyClass = 'active';
      }

      let stepReviewClass = '';
      if (specimen.status === 'In Review') stepReviewClass = 'active';
      else if (specimen.status === 'Finalized') stepReviewClass = 'completed';

      let stepFinalClass = '';
      if (specimen.status === 'Finalized') stepFinalClass = 'completed';
      else if (specimen.status === 'Rejected') stepFinalClass = 'rejected';

      // Render connectors
      const conn1Class = stepVirologyClass || stepImmunologyClass ? 'completed' : '';
      const conn2Class = stepReviewClass ? 'active' : (stepReviewClass === 'completed' ? 'completed' : '');
      const conn3Class = stepFinalClass === 'completed' ? 'completed' : (stepFinalClass === 'rejected' ? 'rejected' : '');

      let stepperHTML = '';
      if (specimen.status === 'Rejected') {
        stepperHTML = `
          <div class="stepper">
            <div class="stepper-node completed">
              <div class="step-indicator"></div>
              <span class="step-label">Intake</span>
            </div>
            <div class="step-connector rejected"></div>
            <div class="stepper-node rejected">
              <div class="step-indicator"></div>
              <span class="step-label">Rejected</span>
            </div>
          </div>
        `;
      } else {
        stepperHTML = `
          <div class="stepper">
            <!-- Intake Node -->
            <div class="stepper-node ${stepIntakeClass}">
              <div class="step-indicator"></div>
              <span class="step-label">Intake</span>
            </div>
            
            <div class="step-connector ${conn1Class}"></div>
            
            <!-- Lab Testing Node -->
            <div class="stepper-node ${(stepVirologyClass === 'completed' && stepImmunologyClass === 'completed') || (stepVirologyClass === 'completed' && !immunologyRequested) || (stepImmunologyClass === 'completed' && !virologyRequested) ? 'completed' : (stepVirologyClass || stepImmunologyClass ? 'active' : '')}">
              <div class="step-indicator"></div>
              <span class="step-label">Lab Tests</span>
            </div>
            
            <div class="step-connector ${specimen.status === 'In Review' || specimen.status === 'Finalized' ? 'completed' : ''}"></div>
            
            <!-- Review Node -->
            <div class="stepper-node ${stepReviewClass}">
              <div class="step-indicator"></div>
              <span class="step-label">Review</span>
            </div>
            
            <div class="step-connector ${stepFinalClass === 'completed' ? 'completed' : ''}"></div>
            
            <!-- Completed Node -->
            <div class="stepper-node ${stepFinalClass}">
              <div class="step-indicator"></div>
              <span class="step-label">Approved</span>
            </div>
          </div>
        `;
      }

      // Format status text
      let displayStatus = specimen.status;
      let statusClass = specimen.status.toLowerCase().replace(' ', '_');
      if (specimen.status === 'Processing') {
        const jobs = [];
        if (specimen.virologyStatus === 'Pending' || specimen.virologyStatus === 'In Progress') jobs.push('Virology');
        if (specimen.immunologyStatus === 'Pending' || specimen.immunologyStatus === 'In Progress') jobs.push('Immunology');
        displayStatus = jobs.join(' + ') || 'Processing';
      }

      row.innerHTML = `
        <div class="workflow-sample-info">
          <div class="workflow-sample-icon">${specimen.id.split('-').pop()}</div>
          <div class="workflow-patient">
            <h4>${escapeHtml(specimen.patient.lastName)}, ${escapeHtml(specimen.patient.firstName)}</h4>
            <p>ID: ${specimen.id} | Coll: ${escapeHtml(specimen.specimen.dateCollected)} @ ${escapeHtml(specimen.specimen.timeCollected)}</p>
            ${specimen.resampleOf ? `<div style="font-size:0.7rem; color:var(--accent-cyan); font-weight:600; margin-top:2px;">🔄 Re-sample of ${specimen.resampleOf}</div>` : ''}
            ${specimen.resampledAs ? `<div style="font-size:0.7rem; color:var(--status-completed); font-weight:600; margin-top:2px;">🔄 Re-sampled: ${specimen.resampledAs}</div>` : ''}
          </div>
        </div>
        <div class="workflow-status-flow">
          ${stepperHTML}
        </div>
        <div style="margin-left: 20px;">
          <span class="workflow-action-badge ${statusClass}">${displayStatus}</span>
        </div>
      `;
      workflowBoard.appendChild(row);
    });
  };

  // RENDER: DATABASE REGISTRY SEARCH VIEW
  const renderDatabaseTable = () => {
    const specimens = window.db.getSpecimens();
    const searchTerm = dbSearchInput.value.toLowerCase();
    const filterStatus = dbFilterStatus.value;

    dbTableBody.innerHTML = '';

    const filtered = specimens.filter(s => {
      // Search matches
      const name = `${s.patient.firstName} ${s.patient.lastName}`.toLowerCase();
      const matchSearch = name.includes(searchTerm) || 
                          s.id.toLowerCase().includes(searchTerm) || 
                          (s.patient.chartNumber && s.patient.chartNumber.toLowerCase().includes(searchTerm));
      
      // Filter status
      const matchStatus = filterStatus === 'All' || s.status === filterStatus;
      
      return matchSearch && matchStatus;
    });

    if (filtered.length === 0) {
      dbTableBody.innerHTML = `
        <tr>
          <td colspan="7" style="text-align: center; color: var(--text-muted); padding: 30px;">
            No specimens matching search filters found.
          </td>
        </tr>`;
      return;
    }

    filtered.forEach(s => {
      const tr = document.createElement('tr');
      
      // List test chip highlights
      const testChips = s.tests.map(t => {
        const isV = ['influenza', 'resp_panel', 'norovirus', 'arbovirus', 'dengue', 'orthopox', 'mers_cov', 'other'].includes(t);
        return `<span class="queue-test-chip ${isV ? 'virology' : 'immunology'}">${TEST_NAMES[t] || t}</span>`;
      }).join(' ');

      const statusBadgeClass = s.status.toLowerCase().replace(' ', '_');

      tr.innerHTML = `
        <td style="font-weight: 700; color: var(--accent-cyan);">${s.id}</td>
        <td>
          <div style="font-weight: 600;">${escapeHtml(s.patient.lastName)}, ${escapeHtml(s.patient.firstName)}</div>
          <div style="font-size: 0.75rem; color: var(--text-secondary);">DOB: ${escapeHtml(s.patient.dob)}</div>
          ${s.resampleOf ? `<div style="font-size:0.7rem; color:var(--accent-cyan); font-weight:600; margin-top:2px;">🔄 Re-sample of ${escapeHtml(s.resampleOf)}</div>` : ''}
          ${s.resampledAs ? `<div style="font-size:0.7rem; color:var(--status-completed); font-weight:600; margin-top:2px;">🔄 Re-sampled: ${escapeHtml(s.resampledAs)}</div>` : ''}
        </td>
        <td>
          <div>${escapeHtml(s.specimen.type)} (${escapeHtml(s.specimen.source)})</div>
          <div style="font-size: 0.75rem; color: var(--text-secondary);">Temp: ${escapeHtml(s.specimen.temperature)}°C | Expiry: ${escapeHtml(s.specimen.tubeExpiration)}</div>
        </td>
        <td>
          <div class="queue-card-tests">${testChips}</div>
        </td>
        <td style="font-size: 0.8rem; color: var(--text-secondary);">${s.specimen.dateReceived}</td>
        <td>
          <span class="status-badge ${statusBadgeClass}">
            <span class="dot"></span>
            ${s.status}
          </span>
        </td>
        <td>
          <div style="display: flex; gap: 8px;">
            <div class="action-btn-icon view-report-btn" data-id="${s.id}" title="View Clinical Lab Report">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
              </svg>
            </div>
            <div class="action-btn-icon audit-log-btn" data-id="${s.id}" title="View Operations Audit Log">
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
            </div>
            ${s.status === 'Rejected' && !s.resampledAs ? `
              <div class="action-btn-icon resample-btn" data-id="${s.id}" title="Request Re-sampling" style="background-color: var(--status-rejected-glow); color: var(--status-rejected);">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                  <polyline points="23 4 23 10 17 10"></polyline>
                  <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
                </svg>
              </div>
            ` : ''}
          </div>
        </td>
      `;

      // View Report click handler
      tr.querySelector('.view-report-btn').addEventListener('click', () => {
        switchView('review');
        activeReviewSpecimenId = s.id;
        renderReviewDetail(s.id);
      });

      // Audit Log click handler
      tr.querySelector('.audit-log-btn').addEventListener('click', () => {
        showAuditLog(s.id);
      });

      // Re-sample click handler (only renders for rejected, unsampled entries)
      const resampleBtn = tr.querySelector('.resample-btn');
      if (resampleBtn) {
        resampleBtn.addEventListener('click', () => {
          triggerResampleFlow(s.id);
        });
      }

      dbTableBody.appendChild(tr);
    });
  };

  // Search input and filter listeners
  dbSearchInput.addEventListener('input', renderDatabaseTable);
  dbFilterStatus.addEventListener('change', renderDatabaseTable);


  // INTAKE VIEW: SUBMIT FORM
  intakeForm.addEventListener('submit', (e) => {
    e.preventDefault();

    // Get requested tests checkboxes
    const checkedBoxes = document.querySelectorAll('input[name="requested-tests"]:checked');
    if (checkedBoxes.length === 0) {
      showToast('Specimen dispatch failed: You must select at least one test panel.', 'error');
      return;
    }

    const testList = Array.from(checkedBoxes).map(cb => cb.value);

    // Assemble form data structure matching db schemas
    const formData = {
      patient: {
        firstName: document.getElementById('patient-first-name').value,
        lastName: document.getElementById('patient-last-name').value,
        dob: document.getElementById('patient-dob').value,
        gender: document.getElementById('patient-gender').value,
        maritalStatus: document.getElementById('patient-marital').value,
        race: document.getElementById('patient-race').value,
        address: document.getElementById('patient-address').value,
        city: document.getElementById('patient-city').value,
        state: document.getElementById('patient-state').value,
        zipcode: document.getElementById('patient-zip').value,
        chartNumber: document.getElementById('patient-chart').value,
        medicaidNumber: document.getElementById('patient-medicaid').value,
        providerName: document.getElementById('provider-name').value,
        providerId: ''
      },
      specimen: {
        type: document.getElementById('specimen-type').value,
        source: document.getElementById('specimen-source').value,
        dateCollected: document.getElementById('specimen-date-collect').value,
        timeCollected: document.getElementById('specimen-time-collect').value,
        temperature: document.getElementById('specimen-temp').value,
        tubeExpiration: document.getElementById('specimen-tube-exp').value
      },
      submitter: {
        facilityName: document.getElementById('facility-name').value,
        contactPerson: document.getElementById('facility-contact').value,
        phone: document.getElementById('facility-phone').value
      },
      tests: testList
    };

    // Save into database state
    formData.resampleOf = resampleParentId;
    const newSpecimen = window.db.createSpecimen(formData);

    resampleParentId = null;

    if (newSpecimen.status === 'Rejected') {
      showToast(`Specimen rejected! Temperature alert or tube expired. Logged as ID: ${newSpecimen.id}`, 'error');
    } else {
      showToast(`Specimen successfully registered & routed. Lab ID assigned: ${newSpecimen.id}`, 'success');
      showBarcodeLabel(newSpecimen);
    }

    // Reset Form and route back to Dashboard
    intakeForm.reset();
    setTodayDates();
    switchView('dashboard');
  });

  // Clear Intake Form button listener
  intakeClearBtn.addEventListener('click', () => {
    intakeForm.reset();
    setTodayDates();
    resampleParentId = null;
    showToast('Intake form cleared and re-sample mode deactivated.');
  });


  // RENDER: VIROLOGY QUEUE LIST
  const renderVirologyQueue = () => {
    const specimens = window.db.getSpecimens();
    const query = virologySearch.value.toLowerCase();
    
    // Filter specimens needing virology
    const filtered = specimens.filter(s => {
      const matchesSearch = `${s.patient.firstName} ${s.patient.lastName}`.toLowerCase().includes(query) || s.id.toLowerCase().includes(query);
      const needsVirology = s.virologyStatus === 'Pending' || s.virologyStatus === 'In Progress';
      return matchesSearch && needsVirology;
    });

    virologyQueueList.innerHTML = '';
    
    if (filtered.length === 0) {
      virologyQueueList.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 20px;">No pending virology samples.</div>`;
      // Clear detail view if active deleted or none left
      if (!filtered.some(s => s.id === activeVirologySpecimenId)) {
        clearDetailState(virologyDetailPanel, 'Select a specimen to input Virology PCR assays.');
      }
      return;
    }

    filtered.forEach(s => {
      const card = document.createElement('div');
      card.className = `queue-item-card ${activeVirologySpecimenId === s.id ? 'active' : ''}`;
      
      const vTests = s.tests.filter(t => ['influenza', 'resp_panel', 'norovirus', 'arbovirus', 'dengue', 'orthopox', 'mers_cov', 'other'].includes(t));
      const testChips = vTests.map(t => `<span class="queue-test-chip virology">${TEST_NAMES[t] || t}</span>`).join(' ');

      card.innerHTML = `
        <div class="queue-card-header">
          <span class="queue-card-id">${s.id}</span>
          <span class="queue-card-time">Recd: ${s.specimen.dateReceived.split(' ')[0]}</span>
        </div>
        <div class="queue-card-name">${escapeHtml(s.patient.lastName)}, ${escapeHtml(s.patient.firstName)}</div>
        <div class="queue-card-tests">${testChips}</div>
      `;

      card.addEventListener('click', () => {
        activeVirologySpecimenId = s.id;
        // Re-render queue list to update active card visual highlight
        renderVirologyQueue();
        renderVirologyDetail(s.id);
      });

      virologyQueueList.appendChild(card);
    });

    // Auto-select first in list if none active but items exist
    if (!activeVirologySpecimenId && filtered.length > 0) {
      activeVirologySpecimenId = filtered[0].id;
      renderVirologyQueue();
      renderVirologyDetail(filtered[0].id);
    }
  };

  virologySearch.addEventListener('input', renderVirologyQueue);

  // Render Virology Detail Form Panel
  const renderVirologyDetail = (id) => {
    const s = window.db.getSpecimenById(id);
    if (!s) return;

    // Filter which virology tests are requested
    const vTests = s.tests.filter(t => ['influenza', 'resp_panel', 'norovirus', 'arbovirus', 'dengue', 'orthopox', 'mers_cov', 'other'].includes(t));
    
    const VIROLOGY_OPTIONS = [
      'Negative - Target sequence not detected',
      'Positive - DNA/RNA detected',
      'Equivocal - Inconclusive, recommend retesting'
    ];

    let testFieldsHTML = '';
    vTests.forEach(testKey => {
      // Prefill any result already saved for this test so re-opening the desk
      // doesn't hide prior work (and doesn't silently overwrite it on resubmit).
      const existing = s.virologyResults[testKey];
      const existingValue = existing ? existing.value : '';
      const matchedOption = VIROLOGY_OPTIONS.find(o => existingValue.startsWith(o)) || '';
      let noteText = '';
      if (matchedOption) {
        const rest = existingValue.slice(matchedOption.length).trim();
        const m = rest.match(/^\(Notes:\s*(.*)\)$/);
        noteText = m ? m[1] : rest.replace(/^\((.*)\)$/, '$1');
      } else if (existingValue) {
        noteText = existingValue; // legacy/unstructured result — keep it visible
      }

      const optionsHTML = VIROLOGY_OPTIONS.map(o =>
        `<option value="${escapeHtml(o)}"${o === matchedOption ? ' selected' : ''}>${escapeHtml(o)}</option>`
      ).join('');

      testFieldsHTML += `
        <div class="form-group">
          <label style="font-weight:600;">${escapeHtml(TEST_NAMES[testKey] || testKey)} Analysis Result</label>
          <select class="form-control virology-test-input" data-test="${escapeHtml(testKey)}" required>
            <option value="">-- Choose Analysis Result --</option>
            ${optionsHTML}
          </select>
        </div>
        <div class="form-group" style="margin-top: -10px; margin-bottom: 25px;">
          <input type="text" class="form-control virology-note-input" data-test="${escapeHtml(testKey)}" value="${escapeHtml(noteText)}" placeholder="Technician supplementary notes (e.g. Ct values, amplification logs)..." style="font-size: 0.8rem; padding: 8px 12px;">
        </div>
      `;
    });

    virologyDetailPanel.innerHTML = `
      <div class="detail-header">
        <div class="detail-title">
          <h3>Virology Specimen Workdesk</h3>
          <p>Lab Accession ID: <strong style="color: var(--accent-cyan);">${s.id}</strong></p>
        </div>
        <div style="text-align: right;">
          <span class="workflow-action-badge processing">${s.virologyStatus}</span>
        </div>
      </div>

      <!-- Specimen Stats Card -->
      <div class="detail-info-block">
        <div class="info-item">
          <label>Patient Name</label>
          <p>${escapeHtml(s.patient.lastName)}, ${escapeHtml(s.patient.firstName)}</p>
        </div>
        <div class="info-item">
          <label>Gender / DOB</label>
          <p>${escapeHtml(s.patient.gender)} | ${escapeHtml(s.patient.dob)}</p>
        </div>
        <div class="info-item">
          <label>Specimen Details</label>
          <p>${escapeHtml(s.specimen.type)} (${escapeHtml(s.specimen.source)})</p>
        </div>
        <div class="info-item">
          <label>Temp / Tube Exp</label>
          <p>${escapeHtml(s.specimen.temperature)}°C | Exp: ${escapeHtml(s.specimen.tubeExpiration)}</p>
        </div>
      </div>

      <!-- Test Input Form -->
      <form id="virology-results-form" onsubmit="return false;">
        <div class="test-entry-form">
          <div class="form-section-title">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
            Assay Results Entry
          </div>
          
          ${testFieldsHTML}

          <div class="form-group">
            <label style="font-weight: 700;">Analyzing Lab Technician Signature *</label>
            <input type="text" id="virology-tech" class="form-control" required placeholder="Enter name or license ID" value="Jane Doe, MT">
          </div>

          <div style="display: flex; justify-content: flex-end; margin-top: 25px;">
            <button type="submit" class="btn" style="background: linear-gradient(135deg, var(--accent-cyan), var(--accent-indigo));">
              <!-- Check document icon -->
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 4px;">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              Verify & Complete Virology Panel
            </button>
          </div>
        </div>
      </form>
    `;

    // Bind form submit listener
    const form = document.getElementById('virology-results-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const inputs = virologyDetailPanel.querySelectorAll('.virology-test-input');
      const noteInputs = virologyDetailPanel.querySelectorAll('.virology-note-input');
      const technician = document.getElementById('virology-tech').value;
      
      const results = {};
      inputs.forEach(input => {
        const testKey = input.getAttribute('data-test');
        const noteInput = Array.from(noteInputs).find(ni => ni.getAttribute('data-test') === testKey);
        const val = input.value;
        const noteVal = noteInput ? noteInput.value : '';
        
        results[testKey] = val + (noteVal ? ` (Notes: ${noteVal})` : '');
      });

      // Update in local database
      window.db.updateVirologyResults(s.id, results, technician);
      showToast(`Virology results for Specimen ${s.id} validated and sent to review.`);
      
      // Reset selected ID and reload queue
      activeVirologySpecimenId = null;
      renderVirologyQueue();
      updateBadgesAndKPIs();
    });
  };


  // RENDER: IMMUNOLOGY QUEUE LIST
  const renderImmunologyQueue = () => {
    const specimens = window.db.getSpecimens();
    const query = immunologySearch.value.toLowerCase();
    
    const filtered = specimens.filter(s => {
      const matchesSearch = `${s.patient.firstName} ${s.patient.lastName}`.toLowerCase().includes(query) || s.id.toLowerCase().includes(query);
      const needsImmunology = s.immunologyStatus === 'Pending' || s.immunologyStatus === 'In Progress';
      return matchesSearch && needsImmunology;
    });

    immunologyQueueList.innerHTML = '';
    
    if (filtered.length === 0) {
      immunologyQueueList.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 20px;">No pending immunology samples.</div>`;
      if (!filtered.some(s => s.id === activeImmunologySpecimenId)) {
        clearDetailState(immunologyDetailPanel, 'Select a specimen to input serological antibody titers.');
      }
      return;
    }

    filtered.forEach(s => {
      const card = document.createElement('div');
      card.className = `queue-item-card ${activeImmunologySpecimenId === s.id ? 'active' : ''}`;
      
      const iTests = s.tests.filter(t => ['hep_b', 'hep_b_imm', 'hep_c', 'rubella', 'mumps'].includes(t));
      const testChips = iTests.map(t => `<span class="queue-test-chip immunology">${TEST_NAMES[t] || t}</span>`).join(' ');

      card.innerHTML = `
        <div class="queue-card-header">
          <span class="queue-card-id">${s.id}</span>
          <span class="queue-card-time">Recd: ${s.specimen.dateReceived.split(' ')[0]}</span>
        </div>
        <div class="queue-card-name">${escapeHtml(s.patient.lastName)}, ${escapeHtml(s.patient.firstName)}</div>
        <div class="queue-card-tests">${testChips}</div>
      `;

      card.addEventListener('click', () => {
        activeImmunologySpecimenId = s.id;
        renderImmunologyQueue();
        renderImmunologyDetail(s.id);
      });

      immunologyQueueList.appendChild(card);
    });

    // Auto-select first in list
    if (!activeImmunologySpecimenId && filtered.length > 0) {
      activeImmunologySpecimenId = filtered[0].id;
      renderImmunologyQueue();
      renderImmunologyDetail(filtered[0].id);
    }
  };

  immunologySearch.addEventListener('input', renderImmunologyQueue);

  // Render Immunology Detail Form Panel
  const renderImmunologyDetail = (id) => {
    const s = window.db.getSpecimenById(id);
    if (!s) return;

    const iTests = s.tests.filter(t => ['hep_b', 'hep_b_imm', 'hep_c', 'rubella', 'mumps'].includes(t));
    
    const IMMUNOLOGY_OPTIONS = [
      'Non-reactive (Negative)',
      'Reactive (Positive)',
      'Equivocal'
    ];

    let testFieldsHTML = '';
    iTests.forEach(testKey => {
      // Prefill any result already saved for this test so re-opening the desk
      // doesn't hide prior work (and doesn't silently overwrite it on resubmit).
      const existing = s.immunologyResults[testKey];
      const existingValue = existing ? existing.value : '';
      const matchedOption = IMMUNOLOGY_OPTIONS.find(o => existingValue.startsWith(o)) || '';
      let noteText = '';
      if (matchedOption) {
        const rest = existingValue.slice(matchedOption.length).trim();
        noteText = rest.replace(/^\((.*)\)$/, '$1');
      } else if (existingValue) {
        noteText = existingValue; // legacy/unstructured result — keep it visible
      }

      const optionsHTML = IMMUNOLOGY_OPTIONS.map(o =>
        `<option value="${escapeHtml(o)}"${o === matchedOption ? ' selected' : ''}>${escapeHtml(o)}</option>`
      ).join('');

      testFieldsHTML += `
        <div class="form-group">
          <label style="font-weight:600;">${escapeHtml(TEST_NAMES[testKey] || testKey)} Analysis Result</label>
          <select class="form-control immunology-test-input" data-test="${escapeHtml(testKey)}" required>
            <option value="">-- Choose Analysis Result --</option>
            ${optionsHTML}
          </select>
        </div>
        <div class="form-group" style="margin-top: -10px; margin-bottom: 25px;">
          <input type="text" class="form-control immunology-note-input" data-test="${escapeHtml(testKey)}" value="${escapeHtml(noteText)}" placeholder="Titer value / supplementary quantitative notes (e.g. 1.25 IU/mL)..." style="font-size: 0.8rem; padding: 8px 12px;">
        </div>
      `;
    });

    immunologyDetailPanel.innerHTML = `
      <div class="detail-header">
        <div class="detail-title">
          <h3>Immunology / Serology Workdesk</h3>
          <p>Lab Accession ID: <strong style="color: var(--accent-indigo);">${s.id}</strong></p>
        </div>
        <div style="text-align: right;">
          <span class="workflow-action-badge processing" style="background-color: rgba(99, 102, 241, 0.1); color: var(--accent-indigo); border-color: rgba(99, 102, 241, 0.2);">${s.immunologyStatus}</span>
        </div>
      </div>

      <!-- Specimen Stats Card -->
      <div class="detail-info-block">
        <div class="info-item">
          <label>Patient Name</label>
          <p>${escapeHtml(s.patient.lastName)}, ${escapeHtml(s.patient.firstName)}</p>
        </div>
        <div class="info-item">
          <label>Gender / DOB</label>
          <p>${escapeHtml(s.patient.gender)} | ${escapeHtml(s.patient.dob)}</p>
        </div>
        <div class="info-item">
          <label>Specimen Details</label>
          <p>${escapeHtml(s.specimen.type)} (${escapeHtml(s.specimen.source)})</p>
        </div>
        <div class="info-item">
          <label>Temp / Tube Exp</label>
          <p>${escapeHtml(s.specimen.temperature)}°C | Exp: ${escapeHtml(s.specimen.tubeExpiration)}</p>
        </div>
      </div>

      <!-- Test Input Form -->
      <form id="immunology-results-form" onsubmit="return false;">
        <div class="test-entry-form" style="border-color: rgba(99, 102, 241, 0.15);">
          <div class="form-section-title" style="color: var(--accent-indigo);">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline></svg>
            Serology Titration Entry
          </div>
          
          ${testFieldsHTML}

          <div class="form-group">
            <label style="font-weight: 700;">Analyzing Serology Lab Tech Signature *</label>
            <input type="text" id="immunology-tech" class="form-control" required placeholder="Enter name or license ID" value="Marcus Chen, MT">
          </div>

          <div style="display: flex; justify-content: flex-end; margin-top: 25px;">
            <button type="submit" class="btn" style="background: linear-gradient(135deg, var(--accent-indigo), var(--accent-teal));">
              <!-- Check document icon -->
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" style="margin-right: 4px;">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              Verify & Complete Immunology Panel
            </button>
          </div>
        </div>
      </form>
    `;

    // Bind form submit listener
    const form = document.getElementById('immunology-results-form');
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const inputs = immunologyDetailPanel.querySelectorAll('.immunology-test-input');
      const noteInputs = immunologyDetailPanel.querySelectorAll('.immunology-note-input');
      const technician = document.getElementById('immunology-tech').value;
      
      const results = {};
      inputs.forEach(input => {
        const testKey = input.getAttribute('data-test');
        const noteInput = Array.from(noteInputs).find(ni => ni.getAttribute('data-test') === testKey);
        const val = input.value;
        const noteVal = noteInput ? noteInput.value : '';
        
        results[testKey] = val + (noteVal ? ` (${noteVal})` : '');
      });

      window.db.updateImmunologyResults(s.id, results, technician);
      showToast(`Immunology results for Specimen ${s.id} validated and sent to review.`);
      
      activeImmunologySpecimenId = null;
      renderImmunologyQueue();
      updateBadgesAndKPIs();
    });
  };


  // RENDER: PATHOLOGIST REVIEW QUEUE LIST
  const renderReviewQueue = () => {
    const specimens = window.db.getSpecimens();
    const query = reviewSearch.value.toLowerCase();
    
    const filtered = specimens.filter(s => {
      const matchesSearch = `${s.patient.firstName} ${s.patient.lastName}`.toLowerCase().includes(query) || s.id.toLowerCase().includes(query);
      
      // Render specimens that are "In Review" OR "Finalized" if viewed directly from DB
      const isReviewable = s.status === 'In Review' || s.status === 'Finalized';
      return matchesSearch && isReviewable;
    });

    reviewQueueList.innerHTML = '';
    
    if (filtered.length === 0) {
      reviewQueueList.innerHTML = `<div style="text-align: center; color: var(--text-muted); padding: 20px;">No reports pending pathologist signoff.</div>`;
      if (!filtered.some(s => s.id === activeReviewSpecimenId)) {
        clearDetailState(reviewDetailPanel, 'Select a completed specimen to view the official pathology report.');
      }
      return;
    }

    filtered.forEach(s => {
      const card = document.createElement('div');
      card.className = `queue-item-card ${activeReviewSpecimenId === s.id ? 'active' : ''}`;
      if (s.status === 'Finalized') {
        card.style.borderColor = 'rgba(16, 185, 129, 0.2)';
      }

      card.innerHTML = `
        <div class="queue-card-header">
          <span class="queue-card-id" style="color: ${s.status === 'Finalized' ? 'var(--status-completed)' : 'var(--status-pending)'}">${s.id}</span>
          <span class="status-badge ${s.status === 'Finalized' ? 'finalized' : 'in_review'}" style="padding: 2px 6px; font-size: 0.65rem;">${s.status}</span>
        </div>
        <div class="queue-card-name">${escapeHtml(s.patient.lastName)}, ${escapeHtml(s.patient.firstName)}</div>
        <div style="font-size: 0.75rem; color: var(--text-secondary); margin-top: 4px;">Tests: ${s.tests.length} panels</div>
      `;

      card.addEventListener('click', () => {
        activeReviewSpecimenId = s.id;
        renderReviewQueue();
        renderReviewDetail(s.id);
      });

      reviewQueueList.appendChild(card);
    });

    // Auto-select first in list
    if (!activeReviewSpecimenId && filtered.length > 0) {
      activeReviewSpecimenId = filtered[0].id;
      renderReviewQueue();
      renderReviewDetail(filtered[0].id);
    }
  };

  reviewSearch.addEventListener('input', renderReviewQueue);

  // Render Consolidated Official Lab Report and Pathologist sign-off
  const renderReviewDetail = (id) => {
    const s = window.db.getSpecimenById(id);
    if (!s) return;

    // Compile rows for results table
    let tableRowsHTML = '';
    
    // Combine virology results
    Object.keys(s.virologyResults).forEach(testKey => {
      const res = s.virologyResults[testKey];
      tableRowsHTML += `
        <tr>
          <td><strong style="color: #0f172a;">Virology: ${escapeHtml(TEST_NAMES[testKey] || testKey)}</strong></td>
          <td style="font-weight: 600; color: ${res.value.includes('Positive') ? '#ef4444' : '#1e293b'};">${escapeHtml(res.value)}</td>
          <td style="font-size: 0.75rem; color: #64748b;">${escapeHtml(res.technician)}</td>
          <td style="font-size: 0.75rem; color: #64748b;">${escapeHtml(res.date)}</td>
        </tr>
      `;
    });

    // Combine immunology results
    Object.keys(s.immunologyResults).forEach(testKey => {
      const res = s.immunologyResults[testKey];
      tableRowsHTML += `
        <tr>
          <td><strong style="color: #0f172a;">Immunology: ${escapeHtml(TEST_NAMES[testKey] || testKey)}</strong></td>
          <td style="font-weight: 600; color: ${res.value.includes('Reactive') ? '#ef4444' : '#1e293b'};">${escapeHtml(res.value)}</td>
          <td style="font-size: 0.75rem; color: #64748b;">${escapeHtml(res.technician)}</td>
          <td style="font-size: 0.75rem; color: #64748b;">${escapeHtml(res.date)}</td>
        </tr>
      `;
    });

    if (tableRowsHTML === '') {
      tableRowsHTML = `<tr><td colspan="4" style="text-align: center; color: #64748b;">No test results logged. Specimen may have been rejected.</td></tr>`;
    }

    // Pathologist action zone (only active if status is "In Review")
    let actionZoneHTML = '';
    if (s.status === 'In Review') {
      actionZoneHTML = `
        <div class="glass-card" style="margin-top: 30px; border-color: var(--status-pending-glow); background: rgba(245, 158, 11, 0.04);">
          <div class="form-section-title" style="color: var(--status-pending); margin-bottom: 12px;">
            Pathology Validation & Diagnostic Authorization
          </div>
          <form id="finalize-results-form" onsubmit="return false;">
            <div class="form-group">
              <label>Pathologist Interpretations & Interpretive Notes</label>
              <textarea id="pathologist-notes" class="form-control" style="min-height: 80px;" placeholder="Input clinical interpretations, correlation requests, or patient care suggestions..."></textarea>
            </div>
            <div class="form-grid">
              <div class="form-group">
                <label>Authorizing Medical Pathologist *</label>
                <input type="text" id="pathologist-name" class="form-control" required placeholder="Dr. Robert Chase, MD" value="Dr. Robert Chase, MD">
              </div>
              <div class="form-group" style="display: flex; align-items: flex-end;">
                <button type="submit" class="btn" style="width: 100%; background: linear-gradient(135deg, var(--status-pending), var(--status-completed));">
                  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5" style="margin-right: 4px;">
                    <polyline points="9 11 12 14 22 4"></polyline>
                  </svg>
                  Sign & Authorize Final Report
                </button>
              </div>
            </div>
          </form>
        </div>
      `;
    } else if (s.status === 'Finalized') {
      actionZoneHTML = `
        <div class="glass-card" style="margin-top: 30px; border-color: rgba(16, 185, 129, 0.2); background: rgba(16, 185, 129, 0.04);">
          <h4 style="color: var(--status-completed); font-weight: 700; margin-bottom: 8px;">Authorized Specimen Released</h4>
          <p style="font-size: 0.85rem; color: var(--text-secondary);">
            This clinical report has been verified and released to the submitter by <strong>${escapeHtml(s.pathologistReview.signedBy)}</strong> on <strong>${escapeHtml(s.pathologistReview.signedAt)}</strong>.
          </p>
          <div style="font-size: 0.85rem; padding: 12px; background: rgba(255,255,255,0.03); border-radius: 8px; margin-top: 10px; font-style: italic; color: var(--text-primary);">
            &ldquo;${escapeHtml(s.pathologistReview.notes) || 'No pathologist interpretive comments entered.'}&rdquo;
          </div>
          <div style="display: flex; justify-content: flex-end; margin-top: 15px;">
            <button class="btn btn-secondary" onclick="window.print()" style="font-size: 0.8rem; padding: 8px 16px;">Print Official Copy</button>
          </div>
        </div>
      `;
    } else if (s.status === 'Rejected') {
      actionZoneHTML = `
        <div class="glass-card" style="margin-top: 30px; border-color: rgba(239, 68, 68, 0.2); background: rgba(239, 68, 68, 0.04);">
          <h4 style="color: var(--status-rejected); font-weight: 700; margin-bottom: 8px;">Specimen Terminated at Intake</h4>
          <p style="font-size: 0.85rem; color: var(--text-secondary);">
            Rejection Cause: ${escapeHtml(s.rejectionReason)}
          </p>
        </div>
      `;
    }

    reviewDetailPanel.innerHTML = `
      <div class="detail-header" style="margin-bottom: 12px;">
        <div class="detail-title">
          <h3>Consolidated Clinical Laboratory Report</h3>
          <p>Lab Accession ID: <strong style="color: var(--status-pending);">${s.id}</strong></p>
        </div>
        <div>
          <span class="workflow-action-badge ${s.status.toLowerCase().replace(' ', '_')}">${s.status}</span>
        </div>
      </div>

      <!-- Live Printable Report Viewport -->
      <div class="lab-report-preview">
        <div class="report-header">
          <div class="report-logo-area">
            <h1>Lab Clinical diagnostics</h1>
            <p>Virology / Immunology Division</p>
          </div>
          <div class="report-meta-area">
            <h3>Laboratory Report</h3>
            <p>Accession Number: <strong>${s.id}</strong></p>
            <p>Date Generated: ${new Date().toISOString().slice(0, 10)}</p>
          </div>
        </div>

        <div class="report-section-grid">
          <div class="report-info-group">
            <h4>Patient Information</h4>
            <p>Name: <strong>${escapeHtml(s.patient.lastName)}, ${escapeHtml(s.patient.firstName)}</strong></p>
            <p>DOB: ${escapeHtml(s.patient.dob)} | Gender: ${escapeHtml(s.patient.gender)}</p>
            <p>Race: ${escapeHtml(s.patient.race)} | Chart No: ${escapeHtml(s.patient.chartNumber) || 'N/A'}</p>
            <p>Address: ${escapeHtml(s.patient.address) || 'N/A'}, ${escapeHtml(s.patient.city) || 'N/A'}</p>
          </div>
          <div class="report-info-group">
            <h4>Specimen / Submitter Info</h4>
            <p>Specimen Type: <strong>${escapeHtml(s.specimen.type)}</strong></p>
            <p>Source Location: ${escapeHtml(s.specimen.source)}</p>
            <p>Intake Temp: ${escapeHtml(s.specimen.temperature)}°C | Recd: ${escapeHtml(s.specimen.dateReceived)}</p>
            <p>Facility: ${escapeHtml(s.submitter.facilityName) || 'N/A'} (Contact: ${escapeHtml(s.submitter.contactPerson) || 'N/A'})</p>
          </div>
        </div>

        <h4 style="font-size: 0.8rem; text-transform: uppercase; color: #64748b; border-bottom: 2px solid #e2e8f0; padding-bottom: 6px; margin-bottom: 12px;">Diagnostic Panel Results</h4>
        <table class="report-results-table">
          <thead>
            <tr>
              <th>Diagnostic Panel Assay</th>
              <th>Laboratory Value/Result</th>
              <th>Analyzing Technician</th>
              <th>Execution Timestamp</th>
            </tr>
          </thead>
          <tbody>
            ${tableRowsHTML}
          </tbody>
        </table>

        ${s.status === 'Finalized' ? `
          <div class="report-signoff-area">
            <div>
              <strong style="font-size: 0.8rem; text-transform: uppercase; color: #64748b; display: block; margin-bottom: 6px;">Pathologist Comments & Interpretations</strong>
              <p style="font-size: 0.85rem; line-height: 1.4; max-width: 450px;">${escapeHtml(s.pathologistReview.notes) || 'No interpretive comments requested.'}</p>
            </div>
            <div class="report-signature">
              <p>${escapeHtml(s.pathologistReview.signedBy)}</p>
              <p>Authorizing Pathology signature</p>
              <p style="font-size: 0.65rem; color:#94a3b8;">Timestamp: ${escapeHtml(s.pathologistReview.signedAt)}</p>
            </div>
          </div>
        ` : ''}
      </div>

      ${actionZoneHTML}
    `;

    // Bind pathologist validation form submit
    if (s.status === 'In Review') {
      const form = document.getElementById('finalize-results-form');
      form.addEventListener('submit', (e) => {
        e.preventDefault();

        const pathologistName = document.getElementById('pathologist-name').value;
        const notes = document.getElementById('pathologist-notes').value;

        window.db.finalizeSpecimen(s.id, pathologistName, notes);
        showToast(`Official Lab report for Specimen ${s.id} signed and released to clinic.`);
        
        activeReviewSpecimenId = null;
        renderReviewQueue();
        updateBadgesAndKPIs();
      });
    }
  };


  // Helper: Clear details to empty state
  const clearDetailState = (panel, description) => {
    panel.innerHTML = `
      <div class="empty-detail-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4M12 8h.01"></path></svg>
        <h3>No Specimen Active</h3>
        <p>${description}</p>
      </div>
    `;
  };

  // Reset database listener
  resetDbBtn.addEventListener('click', () => {
    window.db.resetDatabase();
    showToast('Database reset successfully back to seed values.', 'success');
    
    // Find active view and refresh
    const activeItem = document.querySelector('.menu-item.active');
    if (activeItem) {
      const currentView = activeItem.getAttribute('data-view');
      activeVirologySpecimenId = null;
      activeImmunologySpecimenId = null;
      activeReviewSpecimenId = null;
      resampleParentId = null;
      refreshViewData(currentView);
    }
  });

  // Trigger Operations Audit Log Modal display
  const showAuditLog = (id) => {
    const s = window.db.getSpecimenById(id);
    if (!s) return;

    document.getElementById('audit-accession-id').textContent = s.id;
    document.getElementById('audit-patient-name').textContent = `${s.patient.lastName}, ${s.patient.firstName}`;
    
    const timeline = document.getElementById('audit-timeline');
    timeline.innerHTML = '';
    
    s.history.forEach((h, index) => {
      const item = document.createElement('div');
      item.className = 'timeline-item';
      
      let dotClass = '';
      if (index === 0) dotClass = 'active';
      else if (h.step.includes('rejected') || h.step.includes('Rejection') || h.step.includes('Terminated')) dotClass = 'rejected';
      else if (h.step.includes('final') || h.step.includes('approved') || h.step.includes('released') || h.step.includes('completed')) dotClass = 'completed';
      
      item.innerHTML = `
        <div class="timeline-dot ${dotClass}"></div>
        <div class="timeline-title" style="font-size: 0.85rem; font-weight:600; color:var(--text-primary);">${h.step}</div>
        <div class="timeline-time" style="font-size: 0.7rem; color:var(--text-muted); margin-top:2px;">${h.time}</div>
      `;
      timeline.appendChild(item);
    });

    document.getElementById('audit-log-modal').style.display = 'flex';
  };

  // Close Audit modal handler
  document.getElementById('close-audit-modal-btn').addEventListener('click', () => {
    document.getElementById('audit-log-modal').style.display = 'none';
  });

  // Render Barcode Label Modal
  const showBarcodeLabel = (s) => {
    document.getElementById('label-patient-name').textContent = `${s.patient.lastName}, ${s.patient.firstName}`;
    document.getElementById('label-patient-dob').textContent = `DOB: ${s.patient.dob}`;
    document.getElementById('label-accession-id').textContent = s.id;
    document.getElementById('label-specimen-type').textContent = s.specimen.type;
    document.getElementById('label-specimen-temp').textContent = `${s.specimen.temperature}°C`;
    document.getElementById('label-specimen-source').textContent = s.specimen.source;
    document.getElementById('label-provider-name').textContent = s.patient.providerName || 'N/A';
    
    const container = document.getElementById('label-tests-container');
    container.innerHTML = '';
    s.tests.forEach(testKey => {
      const isV = ['influenza', 'resp_panel', 'norovirus', 'arbovirus', 'dengue', 'orthopox', 'mers_cov', 'other'].includes(testKey);
      const span = document.createElement('span');
      span.className = `queue-test-chip ${isV ? 'virology' : 'immunology'}`;
      span.style.color = '#ffffff';
      span.style.border = 'none';
      span.style.backgroundColor = isV ? 'var(--accent-cyan)' : 'var(--accent-indigo)';
      span.textContent = TEST_NAMES[testKey] || testKey;
      container.appendChild(span);
    });

    const barcodeBars = document.getElementById('simulated-barcode-bars');
    barcodeBars.innerHTML = '';
    const barcodePattern = [2, 1, 3, 1, 4, 1, 2, 2, 1, 3, 2, 1, 4, 2, 1, 3, 1, 2, 3, 2, 1, 4, 1];
    barcodePattern.forEach((width, idx) => {
      const bar = document.createElement('div');
      bar.style.width = `${width}px`;
      bar.style.backgroundColor = idx % 2 === 0 ? '#000000' : 'transparent';
      bar.style.height = '100%';
      barcodeBars.appendChild(bar);
    });

    document.getElementById('barcode-id-text').textContent = `*${s.id}*`;
    document.getElementById('barcode-label-modal').style.display = 'flex';
  };

  const closeBarcodeModal = () => {
    document.getElementById('barcode-label-modal').style.display = 'none';
  };
  document.getElementById('close-barcode-modal-btn').addEventListener('click', closeBarcodeModal);
  document.getElementById('close-barcode-modal-btn-2').addEventListener('click', closeBarcodeModal);

  // Close modals when clicking outside modal card
  window.addEventListener('click', (e) => {
    const auditModal = document.getElementById('audit-log-modal');
    if (e.target === auditModal) {
      auditModal.style.display = 'none';
    }
    const barcodeModal = document.getElementById('barcode-label-modal');
    if (e.target === barcodeModal) {
      barcodeModal.style.display = 'none';
    }
  });

  // Re-sampling Flow Pre-population
  const triggerResampleFlow = (parentId) => {
    const parent = window.db.getSpecimenById(parentId);
    if (!parent) return;

    resampleParentId = parentId;
    switchView('intake');

    document.getElementById('patient-first-name').value = parent.patient.firstName;
    document.getElementById('patient-last-name').value = parent.patient.lastName;
    document.getElementById('patient-dob').value = parent.patient.dob;
    document.getElementById('patient-address').value = parent.patient.address || '';
    document.getElementById('patient-city').value = parent.patient.city || '';
    document.getElementById('patient-state').value = parent.patient.state || '';
    document.getElementById('patient-zip').value = parent.patient.zipcode || '';
    document.getElementById('patient-gender').value = parent.patient.gender;
    document.getElementById('patient-marital').value = parent.patient.maritalStatus;
    document.getElementById('patient-race').value = parent.patient.race;
    document.getElementById('patient-chart').value = parent.patient.chartNumber || '';
    document.getElementById('patient-medicaid').value = parent.patient.medicaidNumber || '';
    document.getElementById('provider-name').value = parent.patient.providerName || '';

    const checkboxes = document.querySelectorAll('input[name="requested-tests"]');
    checkboxes.forEach(cb => {
      cb.checked = parent.tests.includes(cb.value);
    });

    document.getElementById('specimen-temp').focus();
    showToast(`Re-sampling mode active: Pre-populated patient details for ${parent.patient.lastName}, ${parent.patient.firstName}`, 'success');
  };

  // CSV Exporter Trigger
  // ---- Export panel: gather filtered rows, output CSV or print-to-PDF ----
  const getExportRows = () => {
    const statuses = Array.from(document.querySelectorAll('.export-status:checked')).map(c => c.value);
    const allDates = document.getElementById('export-all-dates').checked;
    const startVal = document.getElementById('export-date-start').value;
    const endVal = document.getElementById('export-date-end').value;

    return window.db.getSpecimens().filter(s => {
      if (statuses.length && !statuses.includes(s.status)) return false;
      if (!allDates) {
        const d = (s.specimen.dateReceived || '').slice(0, 10);
        if (startVal && d < startVal) return false;
        if (endVal && d > endVal) return false;
      }
      return true;
    });
  };

  const exportRegistryCSV = (rows) => {
    let csvContent = 'data:text/csv;charset=utf-8,';
    csvContent += 'Lab ID,Patient Name,DOB,Gender,Specimen Type,Source,Temperature (C),Received Date,Tests,Status,Pathologist Sign-off,Notes\n';
    rows.forEach(s => {
      const testNamesList = s.tests.map(t => TEST_NAMES[t] || t).join('; ');
      const pathologist = s.pathologistReview ? s.pathologistReview.signedBy : '';
      const notes = s.pathologistReview ? (s.pathologistReview.notes || '').replace(/"/g, '""') : '';
      const row = [
        s.id,
        `"${s.patient.lastName}, ${s.patient.firstName}"`,
        s.patient.dob,
        s.patient.gender,
        s.specimen.type,
        s.specimen.source,
        s.specimen.temperature,
        s.specimen.dateReceived,
        `"${testNamesList}"`,
        s.status,
        `"${pathologist}"`,
        `"${notes}"`
      ].join(',');
      csvContent += row + '\n';
    });
    const link = document.createElement('a');
    link.setAttribute('href', encodeURI(csvContent));
    link.setAttribute('download', `lab_registry_export_${new Date().toISOString().slice(0,10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportRegistryPDF = (rows) => {
    const win = window.open('', '_blank');
    if (!win) { showToast('Pop-up blocked. Allow pop-ups to export PDF.', 'error'); return; }
    const rowsHtml = rows.map(s => {
      const tests = s.tests.map(t => TEST_NAMES[t] || t).join(', ');
      return `<tr>
        <td>${escapeHtml(s.id)}</td>
        <td>${escapeHtml(s.patient.lastName)}, ${escapeHtml(s.patient.firstName)}</td>
        <td>${escapeHtml(s.patient.dob)}</td>
        <td>${escapeHtml(s.specimen.type)} (${escapeHtml(s.specimen.source)})</td>
        <td>${escapeHtml(tests)}</td>
        <td>${escapeHtml(s.specimen.dateReceived)}</td>
        <td>${escapeHtml(s.status)}</td>
      </tr>`;
    }).join('');
    win.document.write(`<!DOCTYPE html><html><head><title>Lab Registry Export</title>
      <style>
        body{font-family:'Inter',Arial,sans-serif;padding:32px;color:#0f172a;}
        h1{font-size:20px;margin:0 0 4px;} p{color:#64748b;margin:0 0 20px;font-size:13px;}
        table{width:100%;border-collapse:collapse;font-size:12px;}
        th,td{border:1px solid #e2e8f0;padding:8px 10px;text-align:left;}
        th{background:#f1f5f9;text-transform:uppercase;font-size:10px;letter-spacing:.5px;}
      </style></head><body>
      <h1>Lab &mdash; Laboratory Registry Export</h1>
      <p>Generated ${escapeHtml(new Date().toLocaleString())} &middot; ${rows.length} record(s)</p>
      <table><thead><tr>
        <th>Lab ID</th><th>Patient</th><th>DOB</th><th>Specimen</th><th>Tests</th><th>Received</th><th>Status</th>
      </tr></thead><tbody>${rowsHtml}</tbody></table>
      </body></html>`);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 300);
  };

  const runExport = () => {
    const rows = getExportRows();
    if (rows.length === 0) { showToast('No records match the selected export filters.', 'error'); return; }
    const type = document.getElementById('export-filetype').value;
    if (type === 'pdf') exportRegistryPDF(rows);
    else exportRegistryCSV(rows);
    showToast(`Exported ${rows.length} record(s) as ${type.toUpperCase()}.`, 'success');
    closeFloat('export');
  };

  // Simulator center controls event listeners
  document.getElementById('sim-add-specimen').addEventListener('click', () => {
    const s = window.db.generateRandomSpecimen();
    if (s.status === 'Rejected') {
      showToast(`Simulated: Registered REJECTED sample ${s.id} (${s.patient.lastName})`, 'error');
    } else {
      showToast(`Simulated: Registered VALID sample ${s.id} (${s.patient.lastName})`, 'success');
      showBarcodeLabel(s);
    }
    
    const activeItem = document.querySelector('.menu-item.active');
    if (activeItem) {
      refreshViewData(activeItem.getAttribute('data-view'));
    }
  });

  document.getElementById('sim-run-assays').addEventListener('click', () => {
    const count = window.db.runAutoAnalyzerForQueues();
    if (count > 0) {
      showToast(`Simulated: Completed assays for ${count} specimens. Sent to pathologist review.`, 'success');
    } else {
      showToast('Simulator: No pending specimens found in Virology/Immunology queues.', 'error');
    }
    
    const activeItem = document.querySelector('.menu-item.active');
    if (activeItem) {
      refreshViewData(activeItem.getAttribute('data-view'));
    }
  });

  document.getElementById('sim-approve-all').addEventListener('click', () => {
    const count = window.db.autoApproveReviewQueue();
    if (count > 0) {
      showToast(`Simulated: Approved & released reports for ${count} specimens.`, 'success');
    } else {
      showToast('Simulator: No specimens pending Pathologist Review.', 'error');
    }
    
    const activeItem = document.querySelector('.menu-item.active');
    if (activeItem) {
      refreshViewData(activeItem.getAttribute('data-view'));
    }
  });

  // ============ FLOATING PANELS (simulation / export / profile) ============
  const FLOATS = {
    sim: { panel: 'sim-panel', overlay: 'sim-overlay' },
    export: { panel: 'export-panel', overlay: 'export-overlay' },
    profile: { panel: 'profile-panel', overlay: 'profile-overlay' }
  };

  const openFloat = (key) => {
    const f = FLOATS[key];
    document.getElementById(f.overlay).style.display = 'block';
    document.getElementById(f.panel).style.display = 'block';
  };

  const closeFloat = (key) => {
    const f = FLOATS[key];
    document.getElementById(f.overlay).style.display = 'none';
    document.getElementById(f.panel).style.display = 'none';
    if (key === 'sim') setSimToggle(false); // reflect the closed state on the toggle
  };

  // Simulation Mode toggle (segmented Off / On) drives the sim panel
  const simSeg = document.getElementById('sim-mode-seg');
  const setSimToggle = (on) => {
    simSeg.querySelectorAll('[data-sim-choice]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.simChoice === (on ? 'on' : 'off'));
    });
    syncSegHandles();
  };
  simSeg.querySelectorAll('[data-sim-choice]').forEach(btn => {
    btn.addEventListener('click', () => {
      const on = btn.dataset.simChoice === 'on';
      setSimToggle(on);
      if (on) openFloat('sim'); else closeFloat('sim');
    });
  });
  document.getElementById('sim-overlay').addEventListener('click', () => closeFloat('sim'));
  document.getElementById('sim-panel-close').addEventListener('click', () => closeFloat('sim'));

  // Export panel wiring
  document.getElementById('export-open-btn').addEventListener('click', () => openFloat('export'));
  document.getElementById('export-overlay').addEventListener('click', () => closeFloat('export'));
  document.getElementById('export-panel-close').addEventListener('click', () => closeFloat('export'));
  document.getElementById('export-run-btn').addEventListener('click', runExport);
  document.getElementById('export-all-dates').addEventListener('change', (e) => {
    document.getElementById('export-date-range').style.display = e.target.checked ? 'none' : 'flex';
  });

  // Profile panel (editable, persisted locally — no server)
  const PROFILE_KEY = 'lab_workflow_profile';
  const loadProfile = () => {
    try { return JSON.parse(localStorage.getItem(PROFILE_KEY)) || {}; } catch (e) { return {}; }
  };
  const profileInitials = (name) => {
    const parts = (name || 'Lab Administrator').trim().split(/\s+/).slice(0, 2);
    return parts.map(w => (w[0] || '').toUpperCase()).join('') || 'LA';
  };
  const renderProfile = () => {
    const p = loadProfile();
    const name = p.name || 'Lab Administrator';
    const role = p.role || 'Central Coordinator';
    document.getElementById('profile-name-display').textContent = name;
    document.getElementById('profile-role-display').textContent = role;
    document.getElementById('profile-avatar').textContent = profileInitials(name);
  };
  const openProfile = () => {
    const p = loadProfile();
    document.getElementById('profile-name-input').value = p.name || 'Lab Administrator';
    document.getElementById('profile-role-input').value = p.role || 'Central Coordinator';
    document.getElementById('profile-email-input').value = p.email || '';
    openFloat('profile');
  };
  document.getElementById('sidebar-user-btn').addEventListener('click', openProfile);
  document.getElementById('profile-overlay').addEventListener('click', () => closeFloat('profile'));
  document.getElementById('profile-panel-close').addEventListener('click', () => closeFloat('profile'));
  document.getElementById('profile-save-btn').addEventListener('click', () => {
    const profile = {
      name: document.getElementById('profile-name-input').value.trim() || 'Lab Administrator',
      role: document.getElementById('profile-role-input').value.trim() || 'Central Coordinator',
      email: document.getElementById('profile-email-input').value.trim()
    };
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    renderProfile();
    closeFloat('profile');
    showToast('Profile saved.', 'success');
  });
  renderProfile();

  // Logout (disabled in prototype — no server connection)
  document.getElementById('logout-btn').addEventListener('click', () => {
    showToast('Logout is disabled in this prototype (no server connection).', 'error');
  });

  // Default app startup routing: Dashboard load
  switchView('dashboard');
});
