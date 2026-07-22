"use strict";

require("./js/tap-adapter.js");
require("./js/game-core.js");

if (globalThis.TapAdapter) {
  globalThis.TapAdapter.boot();
}
