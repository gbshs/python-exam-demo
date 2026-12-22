const PYODIDE_VERSION = "0.27.4";
const PYODIDE_CDN = `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;

let pyodide = null;
let scriptError = null;

// importScripts는 동기 — 실패 시 즉시 캐치
try {
  importScripts(`${PYODIDE_CDN}pyodide.js`);
} catch (e) {
  scriptError = String(e);
}

self.onmessage = async function (e) {
  const { type, code, input } = e.data;

  if (type === "init") {
    if (scriptError) {
      self.postMessage({ type: "error", message: "Pyodide 스크립트 로드 실패: " + scriptError });
      return;
    }
    try {
      pyodide = await loadPyodide({ indexURL: PYODIDE_CDN });
      self.postMessage({ type: "ready" });
    } catch (err) {
      self.postMessage({ type: "error", message: "Pyodide 초기화 실패: " + err });
    }
    return;
  }

  if (type === "run") {
    if (!pyodide) {
      self.postMessage({ type: "error", message: "Pyodide가 초기화되지 않았습니다" });
      return;
    }
    try {
      const runnerCode = `
import sys, json, traceback
from io import StringIO

_user_code = ${JSON.stringify(code)}
_user_input = ${JSON.stringify(input || "")}

_out_buf = StringIO()
_in_buf = StringIO(_user_input)
_old_stdout = sys.stdout
_old_stdin = sys.stdin
sys.stdout = _out_buf
sys.stdin = _in_buf
try:
    exec(_user_code, {})
    _stdout = _out_buf.getvalue()
    _result = json.dumps({"stdout": _stdout, "hasError": False, "errorMsg": ""})
except Exception as _e:
    _stdout = _out_buf.getvalue()
    _result = json.dumps({"stdout": _stdout, "hasError": True, "errorMsg": traceback.format_exc()})
finally:
    sys.stdout = _old_stdout
    sys.stdin = _old_stdin
_result
`;
      const raw = await pyodide.runPythonAsync(runnerCode);
      self.postMessage({ type: "result", data: JSON.parse(raw) });
    } catch (err) {
      self.postMessage({
        type: "error",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }
};
