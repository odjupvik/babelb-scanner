# Babel B static frontends

These files are the camera-safe versions of the Google Apps Script UIs.
Host this folder on HTTPS outside Apps Script, for example GitHub Pages,
Netlify, Cloudflare Pages, or any static web host.

## Files

- `lookup.html` is the static version of `Lookup_App.html`.
- `scans-flow.html` is the static version of `BB_Scans_Flow_UI.html`.
- `locations.html` is the static version of `BB_Location_UI.html`.
- `scans-photo.html` is the static photo/task UI extracted from `Scans_App.js`.
- `gas-runner.js` replaces `google.script.run` with `fetch()` calls to Apps Script.
- `config.example.js` shows the optional deployment config.

## Configure

Either copy `config.example.js` to `config.js` and set:

```js
window.BABELB_GAS_EXEC_URL = 'https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec';
```

Or open any static page once with:

```text
?gasExecUrl=https://script.google.com/macros/s/YOUR_DEPLOYMENT_ID/exec
```

The adapter stores that URL in `localStorage` for later visits.

Do not put the API token in `config.js`. Open the page once with:

```text
?token=YOUR_SECRET_API_TOKEN
```

The token is stored only in browser `localStorage` and sent as `apiToken` in
the JSON body for each Apps Script call.

## Apps Script deployment

Deploy the Apps Script project as a web app after `apps_script_doPost.js` is
pushed. Use the `/exec` URL, not `/dev`, for the static frontend unless you
specifically want test deployments.

The frontend sends JSON as `text/plain;charset=utf-8`:

```js
fetch(GAS_EXEC_URL, {
  method: 'POST',
  headers: { 'Content-Type': 'text/plain;charset=utf-8' },
  body: JSON.stringify({
    apiToken: tokenFromLocalStorage,
    action: 'SF_receiveInput',
    args: [payload]
  })
});
```

This avoids browser OPTIONS preflight requests.
