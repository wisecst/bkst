(() => {
  const host = document.querySelector('.reference-stage-host');
  const params = new URLSearchParams(location.search);
  const complete = params.get('complete');
  const presentation = params.get('presentation') === '1' && window.parent !== window;
  const combinedReview = presentation && params.get('session') === '11' && params.get('review') === 'combined';
  const boundedDocuments = new WeakSet();
  const exampleKey = params.get('example');
  const completeModule = new Map([['dial', 'dial-direction-sign'], ['alarm', 'distance-alarm']]).get(complete);
  const frames = new Map();
  let manifest;
  let mount;
  let frame;
  let range;
  let bounds;
  let activeIndex = -1;
  let entryDirection;
  let entering;
  let requested;
  let timer;
  let fullscreen = false;
  let changeSession;
  let firstPreviousCloses = false;
  let exiting = false;
  let updateToc;

  function referenceModuleURL(entry, base, module) {
    const url = new URL(entry, base);
    if (['dial-direction-sign', 'distance-alarm', 'scarecrow', 'buzzer', 'potentiometer'].includes(module)) {
      url.searchParams.set('build', '20261209-extra-focus');
    }
    if (module === 'ultrasonic') url.searchParams.set('build','20261211-ultra-repeat-next');
    if (module === 'project-activities' && params.get('project')==='grouping') url.hash='grouping';
    return url.href;
  }

  function send(data, target = frame) {
    target?.contentWindow?.postMessage(data, location.origin);
  }

  function setStatus(text) {
    if (!mount) return;
    const status = mount.querySelector('[role="status"]');
    status.textContent = text;
    status.hidden = !text;
  }

  function unavailable() {
    clearTimeout(timer);
    entering = false;
    if (frame) {
      for (const [key, candidate] of frames) if (candidate === frame) frames.delete(key);
      frame.remove();
      frame = undefined;
    }
    setStatus('웹교재를 불러오지 못했습니다.');
  }

  const exampleRoutes = new Map([
    ['potentiometer', { module:'potentiometer', session:'1', controller:'potLesson', index:3, result:'volume',
      marks:['[data-block="volume-set"]','[data-block="volume-map"]'] }],
    ['servo', { module:'servo-motor', session:'3', run:'infoMotorController',
      marks:['.servo-common-task .ec-block[data-category="hardware"]:has(> .ec-row .ec-reporter)'] }],
    ['ultrasonic', { module:'ultrasonic', session:'5', controller:'ultraLesson', index:4, result:'lamp',
      marks:['[data-block="near-condition"]','[data-block="lamp-sensor"]'] }],
    ['buzzer', { module:'buzzer', session:'6', run:'buzzerLesson',
      marks:['#triadPage .ec-block[data-entry-step="5"]'] }],
  ]);
  const example = exampleRoutes.get(exampleKey);
  let completedProject;
  let readyTimer;

  function prepareFinalFrame(current, module) {
    const expires = performance.now() + 16000;
    const attempt = () => {
      if (frame !== current || !entering) return;
      if (performance.now() > expires) { unavailable(); return; }
      const stageWin = current.contentWindow;
      const doc = current.contentDocument?.querySelector('#phycomStage')?.contentDocument;
      const source = doc?.defaultView;
      if (!source || doc.readyState !== 'complete') {
        readyTimer = setTimeout(attempt, 90);
        return;
      }
      const close = () => { if (frame === current) changeSession(1); };
      if (completeModule === module) {
        const project = source?.projectLesson;
        if (!project?.previewCompletion?.(close)) {
          readyTimer = setTimeout(attempt, 90);
          return;
        }
        completedProject = project;
      } else {
        const lesson = example.controller && source?.[example.controller];
        const controller = lesson?.controllers?.get(example.index);
        const run = example.run && source?.[example.run];
        if (!controller && !run?.showCompleteExample) {
          readyTimer = setTimeout(attempt, 90);
          return;
        }
        if (controller) {
          lesson.show(example.index);
          controller.activate(true);
          controller.execution.open(example.result);
        } else {
          run.showCompleteExample();
          // Let the stage finish revealing and sizing the lesson before opening its native result.
          setTimeout(() => { if (frame === current) run.showCompleteExample({run:true}); }, 180);
        }
        // Capture in either nested context before the original lesson moves pages.
        const closeOnDirection = event => {
          const direction = source.lessonUI?.direction(event);
          if (!direction) return;
          event.preventDefault();
          event.stopImmediatePropagation();
          close();
        };
        stageWin.addEventListener('keydown', closeOnDirection, true);
        source.addEventListener('keydown', closeOnDirection, true);
        const style = doc.createElement('style');
        style.textContent = '[data-training-example-reused]>.ec-silhouette>path{stroke:#ffc122!important;stroke-width:4px!important;paint-order:stroke fill}';
        doc.head.append(style);
        for (const selector of example.marks) doc.querySelectorAll(selector).forEach(block => { block.dataset.trainingExampleReused = 'true'; });
      }
      entering = false;
      clearTimeout(timer);
      clearTimeout(readyTimer);
      current.style.visibility = 'visible';
      setStatus('');
      send({ type:'info-fullscreen', on:fullscreen });
    };
    attempt();
  }

  function leaveRange(direction) {
    if (presentation) {
      if (exiting) return;
      exiting = true;
      if (frame) {
        frame.style.visibility = 'hidden';
        send({ type: 'info-pause' });
      }
    }
    changeSession(direction);
  }

  function moveWithinRange(direction) {
    if (exiting) return;
    if (direction < 0 && firstPreviousCloses &&
        (entering || activeIndex === bounds?.first)) {
      leaveRange(direction);
      return;
    }
    if (!frame || entering) return;
    if (direction > 0 && params.get('project') === 'grouping' && activeIndex === bounds?.last) {leaveRange(direction);return;}
    const stage = frame.contentWindow?.lessonStage;
    const original = frame.contentDocument?.querySelector('#phycomStage')?.contentDocument;
    if (combinedReview && direction > 0 && activeIndex === bounds?.last &&
        original?.querySelector('#improve.active .scarecrow-share-record:not([hidden])')) {
      leaveRange(direction);
      return;
    }
    // A full task demonstration includes the comparison as its final in-page action.
    if (direction > 0 && activeIndex === bounds?.last &&
        original?.querySelector('main.wrap > .slide.active .entry-compare-btn[aria-expanded="true"]')) {
      leaveRange(direction);
      return;
    }
    if (!stage?.move) {
      send({ type: 'info-key', key: direction < 0 ? 'ArrowLeft' : 'ArrowRight' });
      return;
    }
    // Let the real lesson handle its animations, popups and other in-page actions.
    // Check the destination synchronously before the browser can paint a new step.
    stage.move(direction);
    const list = [...(original?.querySelectorAll('main.wrap > .slide') ?? [])];
    const index = list.findIndex(page => page.classList.contains('active'));
    if (bounds && index >= 0) {
      if (index < bounds.first || index > bounds.last) leaveRange(index < bounds.first ? -1 : 1);
      else activeIndex = index;
    }
  }

  function guardPresentationRange(original, pages) {
    for (const [index, page] of pages.entries()) {
      page.toggleAttribute('data-training-visible-step', index >= bounds.first && index <= bounds.last);
    }
    if (!original.getElementById('training-range-guard')) {
      const guard = original.createElement('style');
      guard.id = 'training-range-guard';
      // Also protect against browser gestures and changes initiated inside the lesson itself.
      guard.textContent = 'body:has(main.wrap > .slide.active:not([data-training-visible-step])){visibility:hidden!important}';
      original.head.append(guard);
    }
    for (const doc of [frame.contentDocument, original]) {
      if (!doc || boundedDocuments.has(doc)) continue;
      boundedDocuments.add(doc);
      doc.defaultView.addEventListener('keydown', event => {
        if (exiting || entering || event.defaultPrevented || event.ctrlKey || event.metaKey ||
            event.altKey || event.target.closest?.('input,textarea,select,[contenteditable]')) return;
        if (combinedReview && event.key === 'Escape' &&
            !original.fullscreenElement && !original.querySelector('dialog[open]')) {
          event.preventDefault();
          event.stopImmediatePropagation();
          leaveRange(-1);
          return;
        }
        const direction = ['ArrowLeft','PageUp'].includes(event.key) ? -1 :
          ['ArrowRight','PageDown'].includes(event.key) ? 1 : 0;
        if (!direction) return;
        event.preventDefault();
        event.stopImmediatePropagation();
        moveWithinRange(direction);
      }, true);
    }
  }

  function synchronize(items) {
    const original = frame.contentDocument?.querySelector('#phycomStage')?.contentDocument;
    if (completeModule || example) return;
    const pages = [...(original?.querySelectorAll('main.wrap > .slide') ?? [])];
    const first = pages.findIndex(page => page.matches(range.firstPage));
    const last = pages.findIndex(page => page.matches(range.lastPage));
    // The source builds its sidebar asynchronously; wait for a complete report.
    if (!pages.length || pages.length !== items.length) return;
    if (first < 0 || last < first) {
      unavailable();
      return;
    }
    bounds = { first, last };
    if (presentation) guardPresentationRange(original, pages);
    const index = items.findIndex(item => item.active);
    if (index < 0) return;

    if (entering) {
      const destination = entryDirection < 0 ? last : first;
      if ((!requested && index !== destination) || index < first || index > last) {
        if (!requested || index < first || index > last) {
          requested = true;
          send({ type: 'info-jump', index: destination });
        }
        return;
      }
      if (range.seekImprovement && !(entryDirection < 0) &&
          !original.defaultView?.ScarecrowActivities?.seekImprovement?.()) {
        const mountedFrame=frame;
        setTimeout(()=>{
          if (entering && frame === mountedFrame)send({type:'info-report'});
        },80);
        return;
      }
      entering = false;
      clearTimeout(timer);
      frame.style.visibility = 'visible';
      if (presentation) {
        frame.contentWindow?.focus();
      }
      setStatus('');
      send({ type: 'info-fullscreen', on: fullscreen });
    } else if (index < first || index > last) {
      leaveRange(index < first ? -1 : 1);
      return;
    }
    activeIndex = index;
    updateToc(items.slice(first, last + 1).map((item, offset) => ({ ...item, index: first + offset })));
  }

  function getFrame(references, module, session) {
    // The isolated analysis demo starts on the original project’s analysis page.
    const key = session === '10' ? `${module}:analysis` : module;
    const existing = frames.get(key);
    if (existing) return existing;
    const base = new URL(references.publishedBase, location.href);
    const stage = new URL(references.stage, base);
    const source = new URL(referenceModuleURL(references.modules[module].entry, base, module));
    if (session === '10' || combinedReview) source.searchParams.set('page', '10');
    stage.searchParams.set('lesson', source.href);
    stage.searchParams.set('embedded', '1');
    stage.searchParams.set('view', 'content');
    if (module === 'project-activities' && presentation) stage.searchParams.set('align','top');
    if (module === 'buzzer') stage.searchParams.set('workshop', '1');
    stage.searchParams.set('student', '1');

    const next = document.createElement('iframe');
    next.allow = 'autoplay; fullscreen';
    next.allowFullscreen = true;
    next.hidden = true;
    next.src = stage.href;
    frames.set(key, next);
    host.append(next);
    return next;
  }

  async function show(page, direction = 0) {
    const target = page.querySelector('[data-lesson-source]');
    if (target === mount && (frame || entering || !target)) return;
    clearTimeout(timer);
    clearTimeout(readyTimer);
    const previous = frame;
    frame = undefined;
    completedProject = undefined;
    range = undefined;
    bounds = undefined;
    activeIndex = -1;
    mount = target;
    entering = !!target;
    requested = false;
    entryDirection = direction;
    if (!target) {
      if (previous) {
        send({ type: 'info-pause' }, previous);
        previous.hidden = true;
      }
      return;
    }

    setStatus('웹교재를 불러오는 중입니다.');
    if (previous) {
      previous.style.visibility = 'hidden';
      previous.hidden = true;
    }
    try {
      manifest ??= fetch('./lesson-references.json?v=20261211-project-range').then(response => {
        if (!response.ok) throw new Error('Lesson references are unavailable');
        return response.json();
      }).catch(error => {
        manifest = undefined;
        throw error;
      });
      const references = await manifest;
      if (mount !== target) return;
      const session = target.dataset.lessonSource==='project-activities'&&params.get('project')==='grouping'?'project-grouping':target.dataset.lessonSource;
      range = references.sessions[session];
      if (combinedReview) range = { ...range, seekImprovement: false };
      if (example?.session !== session && example) throw new Error('Wrong example session');
      frame = getFrame(references, range.module, session);
      if (previous && previous !== frame) {
        send({ type: 'info-pause' }, previous);
        previous.hidden = true;
      }
      frame.title = page.querySelector('h2').textContent;
      frame.style.visibility = 'hidden';
      frame.hidden = false;
      timer = setTimeout(unavailable, 18000);
      if (completeModule || example) prepareFinalFrame(frame, range.module);
      else send({ type: 'info-report' });
    } catch {
      if (mount === target) unavailable();
    }
  }

  window.addEventListener('message', event => {
    if (!frame || event.source !== frame.contentWindow || event.origin !== location.origin) return;
    if (event.data?.type === 'info-toc') synchronize(event.data.items);
    if (event.data?.type === 'info-boundary' && bounds && !completeModule && !example) {
      const direction = event.data.direction;
      if ((direction === -1 && activeIndex === bounds.first) ||
          (direction === 1 && activeIndex === bounds.last)) leaveRange(direction);
    }
  });
  window.infoShell = { fullscreen: () => window.infoFullscreen.toggle() };
  window.trainingReference = {
    bind({ onBoundary, onToc, firstPreviousCloses: closeFirstPrev }) {
      changeSession = onBoundary;
      updateToc = onToc;
      firstPreviousCloses = closeFirstPrev;
    },
    show,
    move(direction) {
      if (completeModule && range?.module === completeModule) {
        if (direction > 0) completedProject?.next();
        return true;
      }
      if (example) { if (frame && !entering) changeSession(1); return true; }
      if (completeModule) return true;
      if (presentation) {
        moveWithinRange(direction);
        return true;
      }
      if (!mount || entering || !frame) return false;
      if (!entering) send({ type: 'info-key', key: direction < 0 ? 'ArrowLeft' : 'ArrowRight' });
      return true;
    },
    jump(index) {
      if (bounds && index >= bounds.first && index <= bounds.last) {
        send({ type: 'info-jump', index });
      }
    },
    setFullscreen(on) {
      fullscreen = on;
      if (!entering) send({ type: 'info-fullscreen', on });
    },
  };
})();
