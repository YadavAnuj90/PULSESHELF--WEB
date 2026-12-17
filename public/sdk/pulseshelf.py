"""Server-side PulseShelf v1 client using the Python standard library."""
import json
import http.client
from urllib.parse import urlsplit, urlencode


class PulseShelf:
    def __init__(self, origin, credential, bearer=False):
        url = urlsplit(origin)
        if url.scheme != "https" or not url.hostname:
            raise ValueError("Use an HTTPS origin")
        self.server = (url.hostname, url.port or 443)
        self.headers = ({"Authorization": "Bearer " + credential} if bearer
                        else {"X-API-Key": credential})

    def _request(self, path, payload=None):
        conn = http.client.HTTPSConnection(*self.server, timeout=15)
        try:
            headers = self.headers.copy()
            if payload is not None:
                headers["Content-Type"] = "application/json"
                conn.request("POST", "/api/v1/" + path, json.dumps(payload), headers)
            else:
                conn.request("GET", "/api/v1/" + path, headers=headers)
            response = conn.getresponse()
            if response.status not in (200, 201):
                raise RuntimeError("PulseShelf HTTP " + str(response.status))
            return json.load(response)
        finally:
            conn.close()

    def submit_commerce(self, source, csv):
        return self._request("commerce", {"source": source, "csv": csv})

    def summary(self):
        return self._request("summary")

    def audit(self, before=None):
        return self._request("audit" + ("?" + urlencode({"before": before}) if before else ""))
