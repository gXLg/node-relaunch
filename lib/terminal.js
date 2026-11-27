const os = require("node:os");
const { spawn, spawnSync } = require("child_process");

function escape(args) {
  return args.map(arg => `'${String(arg).replace(/'/g, "'\\''")}'`).join(" ");
}

function getTerminalSpawner(title) {
  switch (process.platform) {
    case "win32":
      return args => ["cmd.exe", "/c", "start", title, ...args];
    case "darwin":
      return args => ["osascript", "-e", `tell application "Terminal" to do script "printf \\"\\\\033]0m;${title}\\\\007\\"; exec ${escape(args)}"`];
    case "linux":
      function exists(term) {
        return !spawnSync("/bin/sh", ["-c", `command -v ${term}`], { "stdio": "ignore" }).status;
      }
      if (exists("x-terminal-emulator")) {
        return args => ["x-terminal-emulator", "-T", title, "-e", ...args];
      }
      if (exists("xterm")) {
        return args => ["xterm", "-T", title, "-e", ...args];
      }
      if (exists("xfce4-terminal")) {
        return args => ["xfce4-terminal", "-T", title, "-e", escape(args)];
      }
      if (exists("gnome-terminal")) {
        return args => ["gnome-terminal", "--title=" + title, "--", ...args];
      }
      if (exists("kitty")) {
        return args => ["kitty", "--title", title, ...args];
      }
    default:
      throw new Error(`Could not find any fitting terminal for your platform '${process.platform}'`);
  }
}

module.exports = { escape, getTerminalSpawner };
