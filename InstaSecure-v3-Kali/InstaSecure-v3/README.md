# InstaSecure v3.0

Offline wordlist manager and local login-security lab for Kali Linux.

## Requirements
- Node.js 18+
- Kali Linux or another system with Node.js
- An interactive terminal

## Run
```bash
node app.js
```
No npm dependencies are required.

## Wordlist workflow
1. Choose **Load / change .txt wordlist**.
2. Enter the path to your wordlist, for example:
   ` /home/kali/Downloads/passwords.txt `
3. Review the entry count, duplicates, and blank lines.
4. Use **Search for a password you already know** for an exact local text search.
5. Use **Remove duplicates** to save a clean copy without overwriting the original.
6. Use **Run local login simulation** to test candidates against a temporary demo password you set in the application.

The local simulator is offline-only. It does not contact Instagram or any remote login service and must not be used with real account credentials. The simulator's temporary password is held in memory only.

## Notes
- Keep wordlists private and handle them securely.
- The known-password search asks you to type the value visibly in the terminal.
- The password audit is a basic heuristic, not a definitive security rating.
