const { spawn } = require("child_process");
const path = require("path");

const ROOT = path.resolve(__dirname);
const jsonServerCmd = path.join(ROOT, "node_modules", ".bin", "json-server.cmd");

const p = spawn(jsonServerCmd, ["--watch", "db.json", "--port", "4000", "--host", "localhost"], {
  cwd: ROOT,
  shell: true,
});
p.stdout.on("data", d => process.stdout.write("[out] " + d));
p.stderr.on("data", d => process.stdout.write("[err] " + d));

async function check() {
  for (let i = 0; i < 20; i++) {
    await new Promise(r => setTimeout(r, 1000));
    try {
      const res = await fetch("http://localhost:4000/routes");
      console.log("FETCH STATUS:", res.status);
      const data = await res.json();
      console.log("DATA COUNT:", data.length);
      p.kill();
      process.exit(0);
    } catch (e) {
      console.log("Waiting...", e.message);
    }
  }
  p.kill();
  process.exit(1);
}
check();
