/*! Copyright (c) 2016 Tony Kuzub, contributor and maintainer (1@like.audio). Licensed under the Apache License, Version 2.0 (http://www.apache.org/licenses/LICENSE-2.0). Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). */
import { msM_L, msM_R, msS_L, msS_R } from "./state";

export function resetLoudness(): void {
  msM_L = 0.0;
  msM_R = 0.0;
  msS_L = 0.0;
  msS_R = 0.0;
}
