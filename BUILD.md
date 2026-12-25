# Walkman

## Desktop

Install Node.js and run these commands from the app directory.

    npm ci --ignore-scripts
    npx --yes electron@39.2.7 .

For a portable distribution unpack the Electron 39.2.7 binary archive for the target system, retain its licenses, remove resources/default_app.asar and copy the app directory with node_modules to resources/app. Rename electron.exe to Walkman.exe or electron to walkman. Keep the executable permissions on Linux.

## Console

Linux

    gcc -O2 console.c -o walkman-cli -lm -ldl -pthread

Windows cross-build with Zig 0.13.0

    zig cc -target x86_64-windows-gnu -O2 console.c -o Walkman-CLI.exe -lshell32 -lole32 -lwinmm

The miniaudio single header is included. No GUI dependencies are needed for the console.

Optional Windows icon and description
Install resedit and pe-library in the directory containing icon.mjs.
The packaging script expects the source Electron executable at new/win/Walkman.exe,
the ICO under digital/app/icon.ico and writes build/win/digital.exe.
Rename this last file to Walkman.exe in the final package.
