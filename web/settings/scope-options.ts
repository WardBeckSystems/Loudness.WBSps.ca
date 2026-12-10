/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (1@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
/** dBFS scope options: loudness reset, log warp and time scale. */

import { type AppContext, saveAppConfig } from '../../../src/app/app-context';

export function initScopeOptions(ctx: AppContext): void {
  const { audio, dbfsView } = ctx;

  if (dbfsView) {
    dbfsView.audioEngine = audio;
    dbfsView.onClear = () => {
      audio.resetLoudness();
    };
  }

  const selectScopeLogWarp = document.getElementById('selectScopeLogWarp') as HTMLSelectElement | null;
  if (selectScopeLogWarp && dbfsView) {
    selectScopeLogWarp.addEventListener('change', (e: any) => {
      dbfsView.setBeta(parseFloat(e.target.value));
    });
  }

  const selectTimeScale = document.getElementById('selectTimeScale') as HTMLSelectElement | null;
  if (selectTimeScale && dbfsView) {
    selectTimeScale.value = dbfsView.timeMode;
    selectTimeScale.addEventListener('change', (e: any) => {
      dbfsView.setTimeMode(e.target.value);
    });
    dbfsView.onTimeModeChange = (mode) => {
      selectTimeScale.value = mode;
      saveAppConfig(ctx);
    };
  }
}
