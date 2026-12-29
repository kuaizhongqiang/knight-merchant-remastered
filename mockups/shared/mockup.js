/* Mockup shell interactions: state switching, auto-fit preview, capture mode. */
(function () {
  'use strict';

  var params = new URLSearchParams(window.location.search);
  var capture = params.get('capture') === '1';
  var body = document.body;
  var frame = document.querySelector('[data-mockup-frame]');
  var stage = frame ? frame.parentElement : null;
  var viewport = document.querySelector('.mockup-viewport');
  var states = Array.prototype.slice.call(document.querySelectorAll('[data-mockup-state]'));
  var controls = document.querySelector('[data-mockup-state-controls]');
  var buttons = [];

  if (capture) {
    body.classList.add('is-capture');
  }

  function stateFromUrl() {
    var s = params.get('state');
    if (s) return s;
    if (states.length) return states[0].getAttribute('data-mockup-state');
    return '';
  }

  function updateUrl(state) {
    var next = new URLSearchParams(window.location.search);
    if (state) next.set('state', state);
    else next.delete('state');
    var qs = next.toString();
    window.history.replaceState(null, '', window.location.pathname + (qs ? '?' + qs : ''));
  }

  function setState(state, pushUrl) {
    if (!state) return;
    states.forEach(function (panel) {
      var active = panel.getAttribute('data-mockup-state') === state;
      panel.classList.toggle('is-active', active);
      panel.setAttribute('aria-hidden', active ? 'false' : 'true');
    });
    buttons.forEach(function (button) {
      var active = button.getAttribute('data-mockup-target') === state;
      button.classList.toggle('is-pressed', active);
      button.setAttribute('aria-pressed', active ? 'true' : 'false');
    });
    body.setAttribute('data-active-mockup-state', state);
    if (pushUrl !== false) updateUrl(state);
  }

  if (controls && states.length) {
    states.forEach(function (panel) {
      var state = panel.getAttribute('data-mockup-state');
      var label = panel.getAttribute('data-mockup-label') || state;
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'ui-button ui-button--small';
      button.setAttribute('data-mockup-target', state);
      button.textContent = label;
      button.addEventListener('click', function () {
        setState(state, true);
      });
      controls.appendChild(button);
      buttons.push(button);
    });
    setState(stateFromUrl(), false);
  }

  var captureButton = document.querySelector('[data-mockup-capture]');
  if (captureButton) {
    captureButton.addEventListener('click', function () {
      var next = new URLSearchParams(window.location.search);
      next.set('capture', '1');
      if (body.getAttribute('data-active-mockup-state')) {
        next.set('state', body.getAttribute('data-active-mockup-state'));
      }
      window.location.search = next.toString();
    });
  }

  function fit() {
    if (!frame || !stage || !viewport) return;
    if (capture) {
      stage.style.width = '';
      stage.style.height = '';
      frame.style.transform = '';
      return;
    }
    var available = Math.max(320, viewport.clientWidth - 48);
    var scale = Math.min(1, available / 1920);
    stage.style.width = 1920 * scale + 'px';
    stage.style.height = 1080 * scale + 'px';
    frame.style.transform = 'scale(' + scale + ')';
  }

  if (frame) {
    fit();
    window.addEventListener('resize', fit);
  }
})();
