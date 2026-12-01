(function () {
  const embedded = new URLSearchParams(location.search).get('embed') === '1';
  if (!embedded) return;
  document.documentElement.classList.add('device-embed');
  window.martubeDeviceBridge = (id, onCommand) => {
    if (parent === window) return;
    const ready = () => parent.postMessage({type: 'martube:device-ready', id, ready: true}, location.origin);
    window.addEventListener('message', event => {
      if (event.origin !== location.origin || event.source !== parent) return;
      const data = event.data;
      if (data?.type !== 'martube:device-command') return;
      if (data.command === 'hello') ready();
      else onCommand(data);
    });
    ready();
  };
}());
