# node-relaunch
Cross-platform CLI wrapper with a reasonable process tree

This library can be used with node.js projects,
to relaunch them in a OS-specific Terminal window.

Useful with packaged projects. Tested on Linux and Windows without packaging and with `@yao-pkg/pkg`

```
Main # Starts IPC server, launches Terminal, waits for IPC connection, launches Executor, forwards stdio, signals initialisation
  Executor # User-defined code

(detached) Terminal
  Controller # Connects to IPC, forwards stdin to IPC, forwards IPC to stdout
```

# Usage

```
npm install node-relaunch
```

```js
const { relaunchInTerminal } = require("node-relaunch");

const { runCli } = require("./lib/cli.js");

(async () => {

  // title, callback
  await relaunchInTerminal("My CLI", runCli);

})();
```
