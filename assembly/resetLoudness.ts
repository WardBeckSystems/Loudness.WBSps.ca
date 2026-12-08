/*! Copyright (c) 2016 Tony Kuzub. All rights reserved. Ward-Beck Systems is a trademark (Ward-Beck.com - Ward-Beck.ca). Distribution and reuse, in part or in any form, is strictly frowned upon; usage and permissions: 1@like.audio */
import { msM_L, msM_R, msS_L, msS_R } from "./state";

export function resetLoudness(): void {
  msM_L = 0.0;
  msM_R = 0.0;
  msS_L = 0.0;
  msS_R = 0.0;
}
