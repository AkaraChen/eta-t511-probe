// bun ctrlc.ts: Ctrl-C into a sleeping command, per shell and per ConPTY, through node-pty.
import { createRequire } from "node:module";
const { spawn } = createRequire(import.meta.url)(
  process.cwd() + "/apps/daemon/node_modules/node-pty",
) as typeof import("node-pty");
const sh = "C:\\Program Files\\Git\\usr\\bin\\sh.exe";
const cases = [
  { name: "pwsh", file: "pwsh.exe", args: ["-NoLogo"], sleep: "Start-Sleep 30\r", after: "Write-Output ('mark' + 'er-ok')\r" },
  { name: "git-sh", file: sh, args: ["--login", "-i"], sleep: "sleep 30\r", after: "printf 'marker-%s\\n' ok\r" },
  { name: "git-sh-lf", file: sh, args: ["--login", "-i"], sleep: "sleep 30\n", after: "printf 'marker-%s\\n' ok\n" },
];
for (const dll of [true, false]) {
  for (const c of cases) {
    let out = "";
    const pty = spawn(c.file, c.args, { cols: 100, rows: 30, cwd: process.cwd(), env: { ...process.env, CHERE_INVOKING: "1" } as Record<string, string>, useConptyDll: dll });
    pty.onData((d) => (out += d));
    await Bun.sleep(3000);
    pty.write(c.sleep);
    await Bun.sleep(1500);
    const t = Date.now();
    pty.write("\x03");
    await Bun.sleep(300);
    pty.write(c.after);
    while (!out.includes("marker-ok") && Date.now() - t < 35000) await Bun.sleep(100);
    const ms = Date.now() - t;
    console.log(`${c.name} conptyDll=${dll}: ${out.includes("marker-ok") ? `marker after ${ms}ms` : "NO marker in 35s"}`);
    pty.kill();
    await Bun.sleep(500);
  }
}
process.exit(0);
