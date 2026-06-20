import { useEffect, useState } from 'react';


function Agents() {

  const [selectedDevice, setSelectedDevice] =
  useState(null);

  const [devices, setDevices] =
    useState([]);

  useEffect(() => {

    const fetchDevices =
      async () => {

        try {

          const res =
            await fetch(
              `${process.env.REACT_APP_API_URL}/devices`
            );

          const data =
            await res.json();

          setDevices(data);

        }

        catch (err) {

          console.error(err);

        }

      };

    fetchDevices();

    const interval =
      setInterval(
        fetchDevices,
        10000
      );

    return () =>
      clearInterval(interval);

  }, []);

  return (

    <div>

      <h2 className="
        text-3xl
        font-bold
        mb-6
      ">
        Agents
      </h2>

      <div className="
        bg-[#111827]
        rounded-2xl
        border
        border-slate-800
        overflow-hidden
      ">

        <div className="
          grid
          grid-cols-7
          px-6
          py-4
          text-xs
          uppercase
          text-slate-500
          border-b
          border-slate-800
        ">

          <div>Hostname</div>
<div>Platform</div>
<div>IP Address</div>
<div>Last Seen</div>
<div>Status</div>
<div>Total Logs</div>
<div>Last Event</div>

        </div>

        {devices.map((device) => {

          const secondsAgo =
            Math.floor(
              (
                Date.now() -
                new Date(
                  device.lastSeen
                )
              ) / 1000
            );

          const online =
            secondsAgo < 60;

          return (

            <div
  key={device.deviceId}
  onClick={() =>
    setSelectedDevice(device)
  }
  className="
    cursor-pointer
    grid
    grid-cols-7
    px-6
    py-4
    border-b
    border-slate-800
  "
>

              <div>
                {device.hostname}
              </div>

              <div>
                {device.platform}
              </div>

              <div>
                {device.ip}
              </div>

              <div>
                {secondsAgo}s ago
              </div>

              <div>

                <span className={`
                  px-3
                  py-1
                  rounded-full
                  text-xs
                  font-semibold
                  ${
                    online
                      ? 'bg-green-500/10 text-green-400'
                      : 'bg-red-500/10 text-red-400'
                  }
                `}>

                  {
                    online
                      ? 'ONLINE'
                      : 'OFFLINE'
                  }

                </span>

              </div>
              <div>
  {device.totalLogs}
</div>

<div
  className="
    truncate
    max-w-[220px]
  "
>
  {device.lastEvent}
</div>

            </div>

          );

        })}

      </div>
{
  selectedDevice && (

    <div
      className="
        fixed
        inset-0
        bg-black/70
        flex
        items-center
        justify-center
      "
    >

      <div
        className="
          bg-[#111827]
          p-6
          rounded-xl
          w-[500px]
        "
      >

        <h2 className="text-xl font-bold mb-4">
          Device Details
        </h2>

        <p>
          Hostname:
          {selectedDevice.hostname}
        </p>

        <p>
          Platform:
          {selectedDevice.platform}
        </p>

        <p>
          IP:
          {selectedDevice.ip}
        </p>

        <p>
          Last Seen:
          {selectedDevice.lastSeen}
        </p>

        <p>
          Total Logs:
          {selectedDevice.totalLogs}
        </p>

        <p>
          Last Event:
          {selectedDevice.lastEvent}
        </p>

        <button
          onClick={() =>
            setSelectedDevice(null)
          }
          className="
            mt-4
            px-4
            py-2
            bg-red-600
            rounded
          "
        >
          Close
        </button>

      </div>

    </div>

  )
}
    </div>

  );

}

export default Agents;