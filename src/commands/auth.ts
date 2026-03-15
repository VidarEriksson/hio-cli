import { Command } from "commander";
import * as readline from "readline";
import { createClient, handleError } from "../api.js";
import { saveTokens, clearTokens, getRefreshToken } from "../config.js";

function prompt(question: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });
    if (hidden) {
      // Hide input for password
      process.stdout.write(question);
      process.stdin.setRawMode(true);
      let input = "";
      process.stdin.resume();
      process.stdin.setEncoding("utf8");
      process.stdin.on("data", (rawChar: Buffer | string) => {
        const char = rawChar.toString("utf8");
        if (char === "\n" || char === "\r" || char === "\u0003") {
          process.stdin.setRawMode(false);
          process.stdin.pause();
          process.stdout.write("\n");
          rl.close();
          resolve(input);
        } else if (char === "\u007f") {
          input = input.slice(0, -1);
        } else {
          input += char;
        }
      });
    } else {
      rl.question(question, (answer) => {
        rl.close();
        resolve(answer);
      });
    }
  });
}

export function registerAuthCommands(program: Command) {
  program
    .command("login")
    .description("Log in to Hiarko")
    .option("-e, --email <email>", "Your email")
    .option("-p, --password <password>", "Your password")
    .action(async (opts) => {
      try {
        const email = opts.email ?? (await prompt("Email: "));
        const password = opts.password ?? (await prompt("Password: ", true));
        const client = createClient();
        const { data } = await client.post("/auth/login", { email, password });
        saveTokens(data.accessToken, data.refreshToken);
        console.log("Logged in successfully.");
      } catch (err) {
        handleError(err);
      }
    });

  program
    .command("logout")
    .description("Log out and clear saved token")
    .action(async () => {
      try {
        const refreshToken = getRefreshToken();
        if (refreshToken) {
          await createClient().post("/auth/logout", { refreshToken });
        }
      } catch {
        // best-effort — clear locally regardless
      }
      clearTokens();
      console.log("Logged out.");
    });

  program
    .command("me")
    .description("Show currently authenticated user")
    .action(async () => {
      try {
        const client = createClient();
        const { data } = await client.get("/auth/me");
        const { id, email, name } = data.user;
        console.log(`ID:    ${id}`);
        console.log(`Email: ${email}`);
        if (name) console.log(`Name:  ${name}`);
      } catch (err) {
        handleError(err);
      }
    });

}
