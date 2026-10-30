import { ICONS } from './icons';

export const SOURCE_URL = 'https://github.com/makerjackie/chaoshan';

/** The title lettering: brush characters on a strip of tape over grid paper. */
export function titleMarkup(): string {
  return `<div class="title-lettering" aria-hidden="true">
    <span class="title-date">正月 · 营老爷 · 晴</span>
    <span class="title-zh">潮汕小星球</span>
    <span class="title-en">CHAOSHAN LITTLE PLANET</span>
  </div>`;
}

/** Static markup for the whole interface. Text is filled by `data-copy*`,
 * `data-story` and the setters in GameUI so every language switch is live. */
export function interfaceMarkup(): string {
  const close = (label: string, extra = '') => `<button class="close-button ${extra}" type="button" data-copy-aria="${label}" data-copy-title="${label}">${ICONS.close}</button>`;
  return `
    <section class="intro-screen" data-copy-aria="startScreen">
      <nav class="language-picker title-language" role="group" data-copy-aria="language"></nav>
      <div class="intro-card paper grid">
        <h1 class="logo" data-copy-aria="logoName">${titleMarkup()}</h1>
        <p class="intro-subtitle" data-copy="subtitle"></p>
        <div class="intro-actions">
          <button class="paper-button primary begin-button" type="button" disabled><span class="begin-label"></span><span class="begin-arrow" aria-hidden="true">→</span></button>
          <div class="load-progress" role="progressbar" data-copy-aria="loadingProgress" aria-valuemin="0" aria-valuemax="100"><span class="load-fill"></span></div>
          <p class="loading-copy" role="status"></p>
          <p class="saved-progress" hidden></p>
          <button class="text-button new-journey-button" type="button" hidden data-copy="newJourney"></button>
        </div>
      </div>
      <footer class="intro-footer"><button class="text-button credits-open" type="button" data-copy="credits"></button><span class="dot">·</span><span data-copy="madeWith"></span></footer>
    </section>

    <div class="bubbles" aria-live="polite"></div>
    <div class="photo-flash" hidden></div>

    <div class="hud" hidden>
      <aside class="objective-card paper" data-copy-aria="objective">
        <span class="objective-icon" aria-hidden="true">${ICONS.journal}</span>
        <div class="objective-body">
          <p class="objective-title"></p>
          <p class="objective-detail"></p>
          <div class="compass" hidden data-copy-aria="compass">
            <span class="compass-dial" aria-hidden="true">${ICONS.arrow}</span>
            <span class="compass-label"></span>
          </div>
        </div>
      </aside>
      <div class="utility-controls">
        <button class="icon-button planet-button" type="button" data-copy-aria="planetOpen" data-copy-title="planetShortcut">${ICONS.globe}</button>
        <button class="icon-button photo-button" type="button" data-copy-aria="photoOpen" data-copy-title="photoShortcut">${ICONS.camera}</button>
        <button class="icon-button record-button" type="button" data-copy-aria="recordOpen" data-copy-title="recordShortcut">${ICONS.record}<span class="record-time" aria-hidden="true"></span></button>
        <button class="icon-button help-button" type="button" data-copy-aria="helpOpen" data-copy-title="help">${ICONS.help}</button>
        <button class="icon-button journal-button" type="button" data-copy-aria="journalOpen" data-copy-title="journalShortcut">${ICONS.book}<i class="unseen-badge" hidden></i></button>
        <button class="icon-button wardrobe-button" type="button" data-copy-aria="wardrobeOpen" data-copy-title="wardrobeShortcut">${ICONS.shirt}</button>
        <button class="icon-button settings-button" type="button" data-copy-aria="settingsOpen" data-copy-title="settings">${ICONS.settings}</button>
      </div>
      <div class="gang-strip" role="status" data-copy-aria="gang"></div>
      <p class="clock-tag" aria-live="off"><span class="clock-sun" aria-hidden="true"></span><span class="clock-text"></span></p>
      <div class="interaction-prompt" hidden>
        <button class="interact-chip" type="button"><kbd>E</kbd><span class="chip-text"><b class="prompt-subject"></b><span class="prompt-action"></span></span></button>
      </div>
      <p class="keyboard-hint"><span><kbd>WASD</kbd> <b data-copy="hintMove"></b></span><span><kbd>␣</kbd> <b data-copy="hintShout"></b></span><span><kbd>E</kbd> <b data-copy="hintInteract"></b></span><span><kbd>⇧</kbd> <b data-copy="hintRun"></b></span><span><kbd>J</kbd> <b data-copy="hintJournal"></b></span><span><kbd>M</kbd> <b data-copy="hintPlanet"></b></span></p>
      <div class="touch-controls">
        <div class="joystick" role="application" data-copy-aria="joystick"><div class="joystick-knob"></div></div>
        <div class="touch-actions">
          <button class="touch-button touch-shout" type="button" data-copy-aria="touchShout">${ICONS.shout}<span data-copy="touchShout"></span></button>
          <button class="touch-button touch-interact" type="button" data-copy-aria="touchInteract" disabled>${ICONS.hand}<span data-copy="touchInteract"></span></button>
        </div>
      </div>
    </div>

    <section class="minigame" hidden aria-live="polite"></section>

    <p class="caption" hidden aria-live="polite"></p>
    <div class="notice-paper" role="status" hidden></div>

    <section class="dialogue-overlay" data-copy-aria="dialogue" hidden>
      <div class="dialogue-paper paper" role="dialog" aria-modal="true" aria-labelledby="dialogue-name">
        <p class="dialogue-name" id="dialogue-name"></p>
        ${close('dialogueClose', 'dialogue-close')}
        <p class="dialogue-teo" hidden></p>
        <p class="dialogue-text"></p>
        <div class="dialogue-bottom"><span class="dialogue-step"></span><button class="paper-button primary dialogue-action" type="button"></button></div>
        <span class="dialogue-key" data-copy="dialogueKeys"></span>
      </div>
    </section>

    <section class="modal-overlay help-overlay" hidden>
      <div class="sheet paper help-sheet" role="dialog" aria-modal="true" aria-labelledby="help-title">
        ${close('helpClose', 'sheet-close')}
        <h2 id="help-title" data-copy="helpTitle"></h2>
        <p class="sheet-intro" data-copy="helpIntro"></p>
        <dl class="controls-list">
          <div><dt><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> <small data-copy="keyArrows"></small></dt><dd data-copy="helpMove"></dd></div>
          <div><dt><kbd>⇧</kbd> Shift</dt><dd data-copy="helpRun"></dd></div>
          <div><dt><kbd>␣</kbd> <small data-copy="keySpace"></small></dt><dd data-copy="helpShout"></dd></div>
          <div><dt><kbd>E</kbd></dt><dd data-copy="helpInteract"></dd></div>
          <div><dt><kbd>F</kbd></dt><dd data-copy="helpPhoto"></dd></div>
          <div><dt><small data-copy="keyDrag"></small></dt><dd data-copy="helpOrbit"></dd></div>
          <div><dt><small data-copy="keyWheel"></small></dt><dd data-copy="helpZoom"></dd></div>
          <div><dt><kbd>J</kbd></dt><dd data-copy="helpJournal"></dd></div>
          <div><dt><kbd>M</kbd> <small>Tab</small></dt><dd data-copy="helpPlanet"></dd></div>
          <div><dt><kbd>Esc</kbd></dt><dd data-copy="helpMenu"></dd></div>
        </dl>
        <p class="touch-help" data-copy="helpTouch"></p>
        <button class="paper-button primary help-done" type="button" data-copy="helpDone"></button>
      </div>
    </section>

    <section class="modal-overlay journal-overlay" hidden>
      <div class="sheet paper grid journal-sheet" role="dialog" aria-modal="true" aria-labelledby="journal-title">
        ${close('journalClose', 'sheet-close journal-close')}
        <h2 id="journal-title" data-copy="journalTitle"></h2>
        <p class="journal-count"></p>
        <div class="book-tabs" role="tablist"></div>
        <div class="journal-list"></div>
        <p class="journal-note"></p>
      </div>
    </section>

    <section class="modal-overlay wardrobe-overlay" hidden>
      <div class="wardrobe-stage" aria-hidden="true"><span class="wardrobe-hint" data-copy="wardrobeDrag"></span></div>
      <div class="sheet paper wardrobe-sheet" role="dialog" aria-modal="true" aria-labelledby="wardrobe-title">
        ${close('wardrobeClose', 'sheet-close wardrobe-close')}
        <h2 id="wardrobe-title" data-copy="wardrobe"></h2>
        <p class="sheet-intro" data-copy="wardrobeIntro"></p>
        <div class="wardrobe-rows"></div>
        <div class="wardrobe-actions">
          <button class="ghost-button wardrobe-reset" type="button" data-copy="wardrobeReset"></button>
          <button class="paper-button primary wardrobe-done" type="button" data-copy="wardrobeDone"></button>
        </div>
      </div>
    </section>

    <section class="modal-overlay settings-overlay" hidden>
      <div class="sheet paper settings-sheet" role="dialog" aria-modal="true" aria-labelledby="settings-title">
        ${close('settingsClose', 'sheet-close settings-close')}
        <h2 id="settings-title" data-copy="settings"></h2>
        <div class="settings-row">
          <div class="settings-text"><b data-copy="soundLabel"></b><span data-copy="soundDetail"></span></div>
          <button class="switch sound-switch" type="button" role="switch" aria-checked="true"><span class="switch-knob"></span><span class="switch-label"></span></button>
        </div>
        <div class="settings-row">
          <div class="settings-text"><b data-copy="guidesLabel"></b><span data-copy="guidesDetail"></span></div>
          <button class="switch guides-switch" type="button" role="switch" aria-checked="true"><span class="switch-knob"></span><span class="switch-label"></span></button>
        </div>
        <div class="settings-row stacked">
          <div class="settings-text"><b data-copy="languageLabel"></b></div>
          <nav class="language-picker settings-language" role="group" data-copy-aria="language"></nav>
        </div>
        <div class="settings-actions">
          <button class="ghost-button credits-open" type="button" data-copy="credits"></button>
          <button class="ghost-button reset-open" type="button" data-copy="restart"></button>
        </div>
      </div>
    </section>

    <section class="modal-overlay reset-overlay" hidden>
      <div class="sheet paper reset-sheet" role="alertdialog" aria-modal="true" aria-labelledby="reset-title">
        <h2 id="reset-title" data-copy="resetTitle"></h2>
        <p class="sheet-intro" data-copy="resetDetail"></p>
        <div class="reset-actions"><button class="paper-button primary reset-cancel" type="button" data-copy="keepProgress"></button><button class="paper-button reset-confirm" type="button" data-copy="restart"></button></div>
      </div>
    </section>

    <section class="modal-overlay credits-overlay" hidden>
      <div class="sheet paper credits-sheet" role="dialog" aria-modal="true" aria-labelledby="credits-title">
        ${close('creditsClose', 'sheet-close credits-close')}
        <h2 id="credits-title" class="credits-title">${titleMarkup()}</h2>
        <p class="credits-made" data-copy="creditsMadeBy"></p>
        <p class="credits-follow" data-copy="creditsFollow"></p>
        <p data-copy="creditsOriginal"></p>
        <p data-copy="creditsAudio"></p>
        <p data-copy="creditsFiction"></p>
        <p class="credits-inspired" data-copy-inspired="creditsInspired"></p>
      </div>
    </section>

    <section class="modal-overlay chapter-overlay" hidden>
      <div class="chapter-card" role="dialog" aria-modal="true" aria-labelledby="chapter-title">
        <h2 id="chapter-title" class="sr-only" data-story="end.title"></h2>
        <div class="essay-preview"></div>
        <p class="chapter-end" data-story="end.sub"></p>
        <div class="essay-ps">
          <p class="essay-ps-label" data-story="end.ps.label"></p>
          <div class="essay-ps-to" role="group"></div>
          <input class="essay-ps-input" type="text" maxlength="28" autocomplete="off" enterkeyhint="done">
          <div class="essay-ps-ideas"></div>
        </div>
        <div class="chapter-actions">
          <button class="paper-button primary essay-save" type="button" data-story="end.save"></button>
          <button class="paper-button photo-save" type="button" data-story="end.photo"></button>
          <button class="paper-button chapter-continue" type="button" data-story="end.walk"></button>
          <button class="text-button chapter-restart" type="button" data-story="end.restart"></button>
        </div>
      </div>
    </section>

    <section class="modal-overlay postcard-overlay" hidden>
      <div class="postcard-dialog" role="dialog" aria-modal="true" data-copy-aria="postcardPreview">
        ${close('postcardClose', 'postcard-x')}
        <div class="postcard-preview"><p class="postcard-wait" data-copy="postcardPreparing"></p></div>
        <div class="postcard-actions">
          <button class="paper-button primary postcard-save" type="button" disabled data-copy="postcardSave"></button>
          <button class="paper-button postcard-wander" type="button" data-copy="postcardBack"></button>
        </div>
      </div>
    </section>

    <div class="error-paper paper" role="alert" hidden></div>`;
}
