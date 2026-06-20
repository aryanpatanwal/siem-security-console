const { exec } = require('child_process');

function getWindowsEvents() {

  return new Promise((resolve) => {

    const command =
  'powershell -Command "Get-WinEvent -LogName Security -MaxEvents 100 | Select-Object Id, TimeCreated, Message | ConvertTo-Json -Depth 3"';

    exec(
      command,
      (error, stdout, stderr) => {

        console.log('STDOUT:');
        console.log(stdout);

        console.log('STDERR:');
        console.log(stderr);

        if (error) {

          console.log(error);

          return resolve([]);

        }

        try {

          const events =
            JSON.parse(stdout);

          resolve(
            Array.isArray(events)
              ? events
              : [events]
          );

        } catch (err) {

          console.log(err);

          resolve([]);

        }

      }
    );

  });

}

module.exports = getWindowsEvents;