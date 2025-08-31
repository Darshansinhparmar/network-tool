import React, { useState } from "react";
import "./App.css";

function App() {
  // DNS Lookup states
  const [domain, setDomain] = useState("");
  const [dnsResult, setDnsResult] = useState(null);
  const [loadingDns, setLoadingDns] = useState(false);

  // Reverse DNS states
  const [reverseIp, setReverseIp] = useState("");
  const [reverseResult, setReverseResult] = useState(null);
  const [loadingReverse, setLoadingReverse] = useState(false);

  // IP Analyzer states
  const [ip, setIp] = useState("");
  const [analysis, setAnalysis] = useState(null);

  // Subnet Calculator states
  const [cidrInput, setCidrInput] = useState("");
  const [subnetResult, setSubnetResult] = useState(null);

  // ----------------- FUNCTIONS -----------------
  const resolveDomain = async () => {
    if (!domain.trim()) return;
    setLoadingDns(true);
    setDnsResult(null);

    try {
      const response = await fetch(`https://dns.google/resolve?name=${domain}`);
      const data = await response.json();

      if (data.Answer && data.Answer.length > 0) {
        const records = data.Answer.map((a) => ({
          type: a.type,
          data: a.data,
        }));
        setDnsResult({ domain, records });
      } else {
        setDnsResult({ error: "No records found" });
      }
    } catch (err) {
      setDnsResult({ error: "Lookup failed. Invalid domain?" });
    } finally {
      setLoadingDns(false);
    }
  };

  const resolveReverseDns = async () => {
    if (!reverseIp.trim()) return;
    setLoadingReverse(true);
    setReverseResult(null);

    try {
      const reversed = reverseIp.split(".").reverse().join(".") + ".in-addr.arpa";
      const response = await fetch(
        `https://dns.google/resolve?name=${reversed}&type=PTR`
      );
      const data = await response.json();

      if (data.Answer && data.Answer.length > 0) {
        setReverseResult({ ip: reverseIp, domain: data.Answer[0].data });
      } else {
        setReverseResult({ error: "No PTR record found" });
      }
    } catch (err) {
      setReverseResult({ error: "Reverse lookup failed" });
    } finally {
      setLoadingReverse(false);
    }
  };

  const analyzeIp = () => {
    try {
      const parts = ip.split(".");
      if (parts.length !== 4) {
        setAnalysis({ error: "Invalid IP format" });
        return;
      }

      const firstOctet = parseInt(parts[0]);

      let ipClass = "Unknown";
      if (firstOctet >= 1 && firstOctet <= 126) ipClass = "Class A";
      else if (firstOctet === 127) ipClass = "Loopback Address";
      else if (firstOctet >= 128 && firstOctet <= 191) ipClass = "Class B";
      else if (firstOctet >= 192 && firstOctet <= 223) ipClass = "Class C";
      else if (firstOctet >= 224 && firstOctet <= 239) ipClass = "Class D (Multicast)";
      else if (firstOctet >= 240 && firstOctet <= 254) ipClass = "Class E (Experimental)";
      else ipClass = "Reserved / Invalid";

      const privateRanges = [
        /^10\./,
        /^172\.(1[6-9]|2\d|3[0-1])\./,
        /^192\.168\./,
      ];
      const isPrivate = privateRanges.some((r) => r.test(ip));
      const isApipa = /^169\.254\./.test(ip);

      setAnalysis({ ip, ipClass, isPrivate, isApipa });
    } catch {
      setAnalysis({ error: "Error analyzing IP" });
    }
  };

  const calculateSubnet = () => {
    try {
      if (!cidrInput.includes("/")) {
        setSubnetResult({ error: "Invalid CIDR format. Use x.x.x.x/n" });
        return;
      }
      const [ipAddr, prefixStr] = cidrInput.split("/");
      const prefix = parseInt(prefixStr);
      if (prefix < 0 || prefix > 32) {
        setSubnetResult({ error: "Invalid prefix length" });
        return;
      }

      const ipParts = ipAddr.split(".").map(Number);
      if (ipParts.length !== 4 || ipParts.some((p) => p < 0 || p > 255)) {
        setSubnetResult({ error: "Invalid IP address" });
        return;
      }

      const ipNum =
        (ipParts[0] << 24) |
        (ipParts[1] << 16) |
        (ipParts[2] << 8) |
        ipParts[3];

      const mask = (0xffffffff << (32 - prefix)) >>> 0;
      const network = ipNum & mask;
      const broadcast = network | (~mask >>> 0);

      const networkParts = [
        (network >>> 24) & 255,
        (network >>> 16) & 255,
        (network >>> 8) & 255,
        network & 255,
      ];
      const broadcastParts = [
        (broadcast >>> 24) & 255,
        (broadcast >>> 16) & 255,
        (broadcast >>> 8) & 255,
        broadcast & 255,
      ];

      const totalHosts = prefix === 32 ? 1 : Math.pow(2, 32 - prefix) - 2;
      const firstHost = [...networkParts];
      firstHost[3] += 1;
      const lastHost = [...broadcastParts];
      lastHost[3] -= 1;

      setSubnetResult({
        ip: ipAddr,
        prefix,
        network: networkParts.join("."),
        broadcast: broadcastParts.join("."),
        totalHosts,
        range: `${firstHost.join(".")} - ${lastHost.join(".")}`,
      });
    } catch {
      setSubnetResult({ error: "Error calculating subnet" });
    }
  };

  // ----------------- UI -----------------
  return (
    <div className="app-container">
      <h1 className="title">🌐 Network Utility Tool</h1>

      {/* 👇 Cards Wrapper */}
      <div className="cards-wrapper">

        {/* DNS Lookup */}
        <div className="card">
          <h2 className="subtitle">🔎 DNS Lookup</h2>
          <input
            type="text"
            placeholder="Enter domain (e.g. google.com)"
            value={domain}
            onChange={(e) => setDomain(e.target.value)}
            className="input"
          />
          <button onClick={resolveDomain} className="btn btn-blue">
            Resolve IP
          </button>
          {loadingDns && <p className="loading">Loading...</p>}
          {dnsResult && (
            <div className="output">
              {dnsResult.error ? (
                <p className="error">{dnsResult.error}</p>
              ) : (
                <div>
                  <p><b>Domain:</b> {dnsResult.domain}</p>
                  <ul>
                    {dnsResult.records.map((r, i) => (
                      <li key={i}>
                        {r.type === 1 ? "A" : r.type === 5 ? "CNAME" : r.type} → {r.data}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Reverse DNS Lookup */}
        <div className="card">
          <h2 className="subtitle">↩️ Reverse DNS Lookup</h2>
          <input
            type="text"
            placeholder="Enter IP (e.g. 8.8.8.8)"
            value={reverseIp}
            onChange={(e) => setReverseIp(e.target.value)}
            className="input"
          />
          <button onClick={resolveReverseDns} className="btn btn-purple">
            Resolve Domain
          </button>
          {loadingReverse && <p className="loading">Loading...</p>}
          {reverseResult && (
            <div className="output">
              {reverseResult.error ? (
                <p className="error">{reverseResult.error}</p>
              ) : (
                <div>
                  <p><b>IP:</b> {reverseResult.ip}</p>
                  <p><b>Domain:</b> {reverseResult.domain}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* IP Analyzer */}
        <div className="card">
          <h2 className="subtitle">💻 IP Analyzer</h2>
          <input
            type="text"
            placeholder="Enter IP (e.g. 192.168.1.1)"
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            className="input"
          />
          <button onClick={analyzeIp} className="btn btn-green">
            Analyze
          </button>
          {analysis && (
            <div className="output">
              {analysis.error ? (
                <p className="error">{analysis.error}</p>
              ) : (
                <div>
                  <p><b>IP:</b> {analysis.ip}</p>
                  <p><b>Class:</b> {analysis.ipClass}</p>
                  <p>
                    <b>Type:</b>{" "}
                    {analysis.isPrivate
                      ? "Private"
                      : analysis.isApipa
                      ? "APIPA (Automatic Private IP)"
                      : "Public"}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Subnet Calculator */}
        <div className="card">
          <h2 className="subtitle">📐 Subnet Calculator</h2>
          <input
            type="text"
            placeholder="Enter IP/CIDR (e.g. 192.168.1.10/24)"
            value={cidrInput}
            onChange={(e) => setCidrInput(e.target.value)}
            className="input"
          />
          <button onClick={calculateSubnet} className="btn btn-orange">
            Calculate
          </button>
          {subnetResult && (
            <div className="output">
              {subnetResult.error ? (
                <p className="error">{subnetResult.error}</p>
              ) : (
                <div>
                  <p><b>IP:</b> {subnetResult.ip}/{subnetResult.prefix}</p>
                  <p><b>Network:</b> {subnetResult.network}</p>
                  <p><b>Broadcast:</b> {subnetResult.broadcast}</p>
                  <p><b>Total Hosts:</b> {subnetResult.totalHosts}</p>
                  <p><b>Range:</b> {subnetResult.range}</p>
                </div>
              )}
            </div>
          )}
        </div>

      </div> {/* cards-wrapper end */}
    </div>
  );
}

export default App;
