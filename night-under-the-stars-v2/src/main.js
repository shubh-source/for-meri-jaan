import { NightScene } from './scene/NightScene.js';
import { AmbientAudio } from './audio/AmbientAudio.js';
import {
  loadActiveConfig,
  saveCustomConfig,
  resetCustomConfig,
  formatSpecialDate,
} from './config/storyConfig.js';

function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

function init() {
  const container = document.getElementById('canvas-container');
  const loadingOverlay = document.getElementById('loading-overlay');
  const loaderBarFill = document.getElementById('loader-bar-fill');
  const loaderSubtitle = document.getElementById('loader-subtitle');
  const errorOverlay = document.getElementById('error-overlay');
  const errorMessage = document.getElementById('error-message');

  const btnSound = document.getElementById('btn-sound');
  const btnCamera = document.getElementById('btn-camera');
  const btnReset = document.getElementById('btn-reset');
  const btnMeteor = document.getElementById('btn-meteor');
  const btnLetter = document.getElementById('btn-letter');
  const btnPersonalize = document.getElementById('btn-personalize');
  const btnAtmosphere = document.getElementById('btn-atmosphere');
  const btnCinematic = document.getElementById('btn-cinematic');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const btnExitCinematic = document.getElementById('btn-exit-cinematic');
  const introTitle = document.getElementById('intro-title');
  const btnExplore = document.getElementById('btn-explore');
  const btnSkipIntro = document.getElementById('btn-skip-intro');

  const labelBoy = document.getElementById('label-boy');
  const labelGirl = document.getElementById('label-girl');
  const headerTitle = document.getElementById('header-title');
  const headerSubtitle = document.getElementById('header-subtitle');
  const headerDate = document.getElementById('header-date');
  const introHeadingText = document.getElementById('intro-heading-text');
  const introSubtitleText = document.getElementById('intro-subtitle-text');

  const storyPanel = document.getElementById('story-panel');
  const storyLabel = document.getElementById('story-label');
  const storyText = document.getElementById('story-text');
  const btnCloseStory = document.getElementById('btn-close-story');
  const btnResetConstellation = document.getElementById('btn-reset-constellation');

  const finalLetterOverlay = document.getElementById('final-letter-overlay');
  const letterHeading = document.getElementById('letter-heading');
  const letterDate = document.getElementById('letter-date');
  const letterBody = document.getElementById('letter-body');
  const btnCloseLetter = document.getElementById('btn-close-letter');

  const personalizePanel = document.getElementById('personalize-panel');
  const btnClosePersonalize = document.getElementById('btn-close-personalize');
  const btnResetPersonalize = document.getElementById('btn-reset-personalize');
  const btnSavePersonalize = document.getElementById('btn-save-personalize');

  const inpBoyName = document.getElementById('inp-boy-name');
  const inpGirlName = document.getElementById('inp-girl-name');
  const inpShowNames = document.getElementById('inp-show-names');
  const inpTitle = document.getElementById('inp-title');
  const inpSubtitle = document.getElementById('inp-subtitle');
  const inpDate = document.getElementById('inp-date');
  const inpHiddenMsg = document.getElementById('inp-hidden-msg');
  const inpMemMoon = document.getElementById('inp-mem-moon');
  const inpMemFireflies = document.getElementById('inp-mem-fireflies');
  const inpMemHill = document.getElementById('inp-mem-hill');
  const inpNoteHeading = document.getElementById('inp-note-heading');
  const inpNoteBody = document.getElementById('inp-note-body');

  let nightScene = null;
  let savedConfig = loadActiveConfig();
  let liveConfig = JSON.parse(JSON.stringify(savedConfig));

  const applyConfigToUI = (cfg) => {
    const title = cfg.mainHeading || 'A Night Under The Stars';
    headerTitle.textContent = title;
    document.querySelector('.loader-title').textContent = title;
    introHeadingText.textContent = title;

    headerSubtitle.textContent = cfg.subtitle || '';
    headerSubtitle.classList.toggle('hidden', !cfg.subtitle);
    introSubtitleText.textContent = cfg.subtitle || '';
    introSubtitleText.classList.toggle('hidden', !cfg.subtitle);

    const formattedDate = formatSpecialDate(cfg.specialDate);
    headerDate.textContent = formattedDate;
    headerDate.classList.toggle('hidden', !formattedDate);
    letterDate.textContent = formattedDate;
    letterDate.classList.toggle('hidden', !formattedDate);

    letterHeading.textContent = cfg.finalMessage.heading;
    letterBody.textContent = cfg.finalMessage.message;
    btnCloseLetter.textContent = cfg.finalMessage.closeLabel;

    labelBoy.textContent = cfg.characterLabels.boy || '';
    labelGirl.textContent = cfg.characterLabels.girl || '';

    if (nightScene) {
      nightScene.setStoryConfig(cfg);
    }
  };

  const populatePersonalizeInputs = (cfg) => {
    inpBoyName.value = cfg.characterLabels.boy || '';
    inpGirlName.value = cfg.characterLabels.girl || '';
    inpShowNames.checked = cfg.characterLabels.show !== false;
    inpTitle.value = cfg.mainHeading || '';
    inpSubtitle.value = cfg.subtitle || '';
    inpDate.value = cfg.specialDate || '';
    inpHiddenMsg.value = cfg.hiddenStar.message || '';
    inpMemMoon.value = cfg.memoryPoints.moon.message || '';
    inpMemFireflies.value = cfg.memoryPoints.fireflies.message || '';
    inpMemHill.value = cfg.memoryPoints.hill.message || '';
    inpNoteHeading.value = cfg.finalMessage.heading || '';
    inpNoteBody.value = cfg.finalMessage.message || '';
  };

  const readConfigFromInputs = () => {
    const next = JSON.parse(JSON.stringify(savedConfig));
    next.characterLabels.boy = inpBoyName.value.trim();
    next.characterLabels.girl = inpGirlName.value.trim();
    next.characterLabels.show = inpShowNames.checked;
    next.mainHeading = inpTitle.value.trim() || 'A Night Under The Stars';
    next.subtitle = inpSubtitle.value.trim();
    next.specialDate = inpDate.value.trim();
    next.hiddenStar.message = inpHiddenMsg.value.trim() || savedConfig.hiddenStar.message;
    next.memoryPoints.moon.message = inpMemMoon.value.trim() || savedConfig.memoryPoints.moon.message;
    next.memoryPoints.fireflies.message = inpMemFireflies.value.trim() || savedConfig.memoryPoints.fireflies.message;
    next.memoryPoints.hill.message = inpMemHill.value.trim() || savedConfig.memoryPoints.hill.message;
    next.finalMessage.heading = inpNoteHeading.value.trim() || savedConfig.finalMessage.heading;
    next.finalMessage.message = inpNoteBody.value.trim() || savedConfig.finalMessage.message;
    return next;
  };

  applyConfigToUI(liveConfig);
  populatePersonalizeInputs(liveConfig);

  const atmospherePanel = document.getElementById('atmosphere-panel');
  const btnMoonlight = document.getElementById('btn-moonlight');
  const volWind = document.getElementById('vol-wind');
  const volCrickets = document.getElementById('vol-crickets');
  const volMusic = document.getElementById('vol-music');

  if (!isWebGLAvailable()) {
    loadingOverlay.classList.add('hidden');
    errorOverlay.classList.remove('hidden');
    return;
  }

  const initialQuality = window.innerWidth < 768 ? 'medium' : 'high';
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ambientAudio = new AmbientAudio();

  const finishIntroUI = () => {
    document.body.classList.remove('intro-active');
    introTitle.classList.add('hidden');
    introTitle.classList.remove('visible');
    btnSkipIntro.classList.add('hidden');
    btnExplore.classList.add('hidden');
  };

  if (!reducedMotion) {
    document.body.classList.add('intro-active');
    introTitle.classList.remove('hidden');
    btnSkipIntro.classList.remove('hidden');
  }

  const handleIntroProgress = (tSec, state) => {
    if (state === 'running') {
      // Fade in title around 1.2s, fade out around 5.2s
      const showTitle = tSec >= 1.1 && tSec <= 5.2;
      introTitle.classList.toggle('visible', showTitle);
    } else if (state === 'awaiting_explore') {
      introTitle.classList.remove('visible');
      btnSkipIntro.classList.add('hidden');
      btnExplore.classList.remove('hidden');
    } else if (state === 'done') {
      finishIntroUI();
    }
  };

  const showStoryMessage = (label, text) => {
    storyLabel.textContent = label;
    storyText.textContent = text;
    storyPanel.classList.remove('hidden');
    requestAnimationFrame(() => storyPanel.classList.add('visible'));
  };

  const hideStoryMessage = () => {
    storyPanel.classList.remove('visible');
    window.setTimeout(() => {
      if (!storyPanel.classList.contains('visible')) {
        storyPanel.classList.add('hidden');
      }
    }, 400);
  };

  btnCloseStory.addEventListener('click', hideStoryMessage);

  try {
    nightScene = new NightScene(container, initialQuality, {
      reducedMotion,
      storyConfig: liveConfig,
      onIntroProgress: handleIntroProgress,
      onLoadProgress: (percent, label) => {
        if (loaderBarFill) loaderBarFill.style.width = `${percent}%`;
        if (loaderSubtitle && label) loaderSubtitle.textContent = label;
      },
      onShowMessage: showStoryMessage,
      onConstellationChange: (selectedCount) => {
        btnResetConstellation.classList.toggle('hidden', selectedCount === 0);
      },
      onCharacterProject: (boyPos, girlPos) => {
        const show = liveConfig.characterLabels.show !== false;
        const showBoy = show && !!liveConfig.characterLabels.boy && boyPos.visible;
        const showGirl = show && !!liveConfig.characterLabels.girl && girlPos.visible;
        labelBoy.classList.toggle('hidden', !showBoy);
        labelGirl.classList.toggle('hidden', !showGirl);
        if (showBoy) {
          labelBoy.style.left = `${boyPos.x}px`;
          labelBoy.style.top = `${boyPos.y}px`;
        }
        if (showGirl) {
          labelGirl.style.left = `${girlPos.x}px`;
          labelGirl.style.top = `${girlPos.y}px`;
        }
      },
    });
  } catch (err) {
    console.error('Failed to initialize 3D scene:', err);
    finishIntroUI();
    loadingOverlay.classList.add('hidden');
    errorMessage.textContent = err?.message || 'An unexpected error occurred while starting WebGL.';
    errorOverlay.classList.remove('hidden');
    return;
  }

  btnSkipIntro.addEventListener('click', () => {
    nightScene.skipIntro();
    finishIntroUI();
  });

  btnExplore.addEventListener('click', () => {
    nightScene.enterExploreMode();
    finishIntroUI();
  });

  // Sync initial quality & session audio slider values
  const qualityButtons = document.querySelectorAll('[data-quality]');
  qualityButtons.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.quality === initialQuality);
  });

  const savedVols = ambientAudio.getVolumes();
  volWind.value = String(savedVols.wind);
  volCrickets.value = String(savedVols.crickets);
  volMusic.value = String(savedVols.music);

  // Fade out loading screen once first frame renders
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      loadingOverlay.classList.add('fade-out');
    });
  });

  // Sound toggle (OFF by default)
  btnSound.addEventListener('click', async () => {
    try {
      const playing = await ambientAudio.toggle();
      btnSound.setAttribute('aria-pressed', String(playing));
      btnSound.querySelector('.icon-sound-off').classList.toggle('hidden', playing);
      btnSound.querySelector('.icon-sound-on').classList.toggle('hidden', !playing);
      btnSound.querySelector('.btn-label').textContent = playing ? 'Sound On' : 'Sound Off';
    } catch (err) {
      console.error('Audio playback failed:', err);
    }
  });

  // Camera modes cycle: Landscape -> Couple -> Sky
  const cameraModes = ['landscape', 'couple', 'sky'];
  const cameraLabels = { landscape: 'Landscape', couple: 'Couple', sky: 'Sky' };
  let cameraIndex = 0;

  btnCamera.addEventListener('click', () => {
    cameraIndex = (cameraIndex + 1) % cameraModes.length;
    const mode = cameraModes[cameraIndex];
    nightScene.setCameraMode(mode);
    btnCamera.querySelector('.btn-label').textContent = cameraLabels[mode];
  });

  // Reset camera back to Landscape view
  btnReset.addEventListener('click', () => {
    cameraIndex = 0;
    nightScene.resetCamera();
    btnCamera.querySelector('.btn-label').textContent = cameraLabels.landscape;
  });

  // Interactive shooting star trigger
  btnMeteor.addEventListener('click', () => {
    nightScene.triggerShootingStar();
  });

  // Reset Constellation
  btnResetConstellation.addEventListener('click', () => {
    nightScene.resetConstellation();
    hideStoryMessage();
  });

  // Optional Personal Message Screen
  const openLetter = () => {
    finalLetterOverlay.classList.remove('hidden');
    requestAnimationFrame(() => finalLetterOverlay.classList.add('visible'));
  };

  const closeLetter = () => {
    finalLetterOverlay.classList.remove('visible');
    window.setTimeout(() => {
      if (!finalLetterOverlay.classList.contains('visible')) {
        finalLetterOverlay.classList.add('hidden');
      }
    }, 550);
  };

  btnLetter.addEventListener('click', openLetter);
  btnCloseLetter.addEventListener('click', closeLetter);

  // Personalization panel open/close + live preview + Save + Reset
  const closePersonalizePanel = (revertUnsaved = true) => {
    personalizePanel.classList.add('hidden');
    btnPersonalize.setAttribute('aria-pressed', 'false');
    if (revertUnsaved) {
      liveConfig = JSON.parse(JSON.stringify(savedConfig));
      applyConfigToUI(liveConfig);
      populatePersonalizeInputs(liveConfig);
    }
  };

  btnPersonalize.addEventListener('click', () => {
    const willOpen = personalizePanel.classList.contains('hidden');
    if (willOpen) {
      atmospherePanel.classList.add('hidden');
      btnAtmosphere.setAttribute('aria-pressed', 'false');
      populatePersonalizeInputs(liveConfig);
      personalizePanel.classList.remove('hidden');
      btnPersonalize.setAttribute('aria-pressed', 'true');
    } else {
      closePersonalizePanel(true);
    }
  });

  btnClosePersonalize.addEventListener('click', () => closePersonalizePanel(true));

  [
    inpBoyName,
    inpGirlName,
    inpShowNames,
    inpTitle,
    inpSubtitle,
    inpDate,
    inpHiddenMsg,
    inpMemMoon,
    inpMemFireflies,
    inpMemHill,
    inpNoteHeading,
    inpNoteBody,
  ].forEach((el) => {
    el.addEventListener('input', () => {
      liveConfig = readConfigFromInputs();
      applyConfigToUI(liveConfig);
    });
    el.addEventListener('change', () => {
      liveConfig = readConfigFromInputs();
      applyConfigToUI(liveConfig);
    });
  });

  btnSavePersonalize.addEventListener('click', () => {
    savedConfig = saveCustomConfig(readConfigFromInputs());
    liveConfig = JSON.parse(JSON.stringify(savedConfig));
    applyConfigToUI(liveConfig);
    closePersonalizePanel(false);
  });

  btnResetPersonalize.addEventListener('click', () => {
    savedConfig = resetCustomConfig();
    liveConfig = JSON.parse(JSON.stringify(savedConfig));
    applyConfigToUI(liveConfig);
    populatePersonalizeInputs(liveConfig);
  });

  // Atmosphere popover toggle
  btnAtmosphere.addEventListener('click', () => {
    const isHidden = atmospherePanel.classList.toggle('hidden');
    btnAtmosphere.setAttribute('aria-pressed', String(!isHidden));
  });

  // Wind presets (Gentle / Normal / Breezy)
  const windButtons = document.querySelectorAll('[data-wind]');
  windButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.wind;
      nightScene.setWindMode(mode);
      windButtons.forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  // Moonlight mode toggle
  btnMoonlight.addEventListener('click', () => {
    const next = btnMoonlight.getAttribute('aria-pressed') !== 'true';
    btnMoonlight.setAttribute('aria-pressed', String(next));
    btnMoonlight.querySelector('.toggle-text').textContent = next ? 'Bright' : 'Soft';
    nightScene.setMoonlightMode(next);
  });

  // Quality presets (Low / Med / High)
  qualityButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      const level = btn.dataset.quality;
      nightScene.setQuality(level);
      qualityButtons.forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  // Separate audio volume sliders
  volWind.addEventListener('input', (e) => ambientAudio.setWindVolume(parseFloat(e.target.value)));
  volCrickets.addEventListener('input', (e) => ambientAudio.setCricketsVolume(parseFloat(e.target.value)));
  volMusic.addEventListener('input', (e) => ambientAudio.setMusicVolume(parseFloat(e.target.value)));

  // Cinematic mode toggle
  const setCinematic = (enabled) => {
    document.body.classList.toggle('cinematic-active', enabled);
    btnCinematic.setAttribute('aria-pressed', String(enabled));
    btnExitCinematic.classList.toggle('hidden', !enabled);
    if (enabled) {
      atmospherePanel.classList.add('hidden');
      btnAtmosphere.setAttribute('aria-pressed', 'false');
    }
    nightScene.setCinematicMode(enabled);
  };

  btnCinematic.addEventListener('click', () => {
    const next = !document.body.classList.contains('cinematic-active');
    setCinematic(next);
  });

  btnExitCinematic.addEventListener('click', () => {
    setCinematic(false);
  });

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      if (!personalizePanel.classList.contains('hidden')) {
        closePersonalizePanel(true);
      } else if (!finalLetterOverlay.classList.contains('hidden')) {
        closeLetter();
      } else if (!storyPanel.classList.contains('hidden')) {
        hideStoryMessage();
      } else if (document.body.classList.contains('cinematic-active')) {
        setCinematic(false);
      } else if (!atmospherePanel.classList.contains('hidden')) {
        atmospherePanel.classList.add('hidden');
        btnAtmosphere.setAttribute('aria-pressed', 'false');
      }
    }
  };
  window.addEventListener('keydown', onKeyDown);

  // Fullscreen toggle
  const syncFullscreenUI = () => {
    const isFs = !!document.fullscreenElement;
    btnFullscreen.setAttribute('aria-pressed', String(isFs));
    btnFullscreen.querySelector('.icon-fs-enter').classList.toggle('hidden', isFs);
    btnFullscreen.querySelector('.icon-fs-exit').classList.toggle('hidden', !isFs);
    btnFullscreen.querySelector('.btn-label').textContent = isFs ? 'Exit Full' : 'Fullscreen';
  };

  btnFullscreen.addEventListener('click', async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch (err) {
      console.warn('Fullscreen request declined:', err);
    }
  });

  document.addEventListener('fullscreenchange', syncFullscreenUI);

  window.addEventListener('beforeunload', () => {
    window.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('fullscreenchange', syncFullscreenUI);
    ambientAudio.dispose();
    nightScene.dispose();
  });
}

init();
