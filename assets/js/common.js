(function () {
  "use strict";

  document.documentElement.classList.add("js");

  const nav = document.querySelector(".site-nav");

  if (nav) {
    let ticking = false;

    const updateNav = () => {
      nav.classList.toggle("is-scrolled", window.scrollY > 24);
      ticking = false;
    };

    const requestNavUpdate = () => {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(updateNav);
    };

    updateNav();
    window.addEventListener("scroll", requestNavUpdate, { passive: true });
  }

  document.querySelectorAll("[data-year]").forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });

  const showStaticFallback = () => {
    document.querySelectorAll(".stage").forEach((stage) => {
      if (!stage.classList.contains("is-ready")) {
        stage.classList.add("is-fallback");
      }
    });
  };

  window.addEventListener("error", showStaticFallback);
  window.addEventListener("unhandledrejection", showStaticFallback);
  window.addEventListener("load", () => {
    window.setTimeout(() => {
      document.querySelectorAll(".stage").forEach((stage) => {
        if (!stage.classList.contains("is-ready")) showStaticFallback();
      });
    }, 15000);
  });

  /* ------------------------------------------------------------
     Device-aware downloads
     Detection happens locally in the browser. Nothing is stored.
     ------------------------------------------------------------ */

  const OS_LABELS = {
    windows: "Windows",
    macos: "macOS",
    linux: "Linux",
    android: "Android",
    ios: "iOS",
    chromeos: "ChromeOS",
    unknown: "Unknown OS",
  };

  const OS_ORDER = { windows: 0, macos: 1, linux: 2, android: 3, ios: 4, chromeos: 5 };
  const ARCH_ORDER = { x64: 0, arm64: 1, universal: 2, x86: 3, arm32: 4 };
  const FORMAT_ORDER = {
    msi: 0,
    dmg: 0,
    appimage: 0,
    excel: 0,
    exe: 1,
    pkg: 1,
    deb: 1,
    rpm: 2,
    zip: 3,
    other: 4,
  };

  function normalizeOs(value) {
    const text = String(value || "").toLowerCase();
    if (!text) return "unknown";
    if (text.includes("windows")) return "windows";
    if (text.includes("mac")) return "macos";
    if (text.includes("chrome os") || text.includes("chromeos")) return "chromeos";
    if (text.includes("android")) return "android";
    if (text.includes("ios") || text.includes("ipad")) return "ios";
    if (text.includes("linux")) return "linux";
    return "unknown";
  }

  function archFromClientHints(architecture, bitness) {
    const value = String(architecture || "").toLowerCase();
    if (!value) return null;
    if (value === "arm") return String(bitness) === "32" ? "arm32" : "arm64";
    if (value === "x86") return String(bitness) === "32" ? "x86" : "x64";
    if (value === "arm64" || value === "aarch64") return "arm64";
    if (value === "x64" || value === "amd64") return "x64";
    return null;
  }

  function detectMacArchitectureFromRenderer() {
    // Safari and Firefox do not expose Client Hints. On macOS, an explicit
    // Apple M-series GPU name or Intel/AMD GPU name can help fill the gap.
    try {
      const canvas = document.createElement("canvas");
      const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
      if (!gl) return null;

      const debugInfo = gl.getExtension("WEBGL_debug_renderer_info");
      const renderer = String(
        gl.getParameter(debugInfo ? debugInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER) || ""
      );

      const loseContext = gl.getExtension("WEBGL_lose_context");
      if (loseContext) loseContext.loseContext();

      if (/\bapple\s*(?:m[1-9]|silicon)\b/i.test(renderer)) return "arm64";
      if (/\b(?:intel|amd|radeon)\b/i.test(renderer)) return "x64";
    } catch (error) {
      // Renderer information is optional.
    }
    return null;
  }

  async function detectPlatform() {
    const navigatorInfo = window.navigator || {};
    const userAgent = navigatorInfo.userAgent || "";
    let os = "unknown";
    let arch = null;

    try {
      if (navigatorInfo.userAgentData) {
        os = normalizeOs(navigatorInfo.userAgentData.platform);

        if (typeof navigatorInfo.userAgentData.getHighEntropyValues === "function") {
          const values = await navigatorInfo.userAgentData.getHighEntropyValues([
            "architecture",
            "bitness",
            "platform",
          ]);
          os = normalizeOs(values.platform || navigatorInfo.userAgentData.platform) || os;
          arch = archFromClientHints(values.architecture, values.bitness);
        }
      }
    } catch (error) {
      // Client Hints can be blocked by privacy settings; use the user agent.
    }

    if (os === "unknown") {
      if (/android/i.test(userAgent)) os = "android";
      else if (/iphone|ipad|ipod/i.test(userAgent)) os = "ios";
      else if (/(macintosh|mac os x)/i.test(userAgent) && navigatorInfo.maxTouchPoints > 1) {
        os = "ios";
      } else if (/cros/i.test(userAgent)) os = "chromeos";
      else if (/windows/i.test(userAgent)) os = "windows";
      else if (/(macintosh|mac os x)/i.test(userAgent)) os = "macos";
      else if (/(linux|x11)/i.test(userAgent)) os = "linux";
    }

    if (os === "macos" && navigatorInfo.maxTouchPoints > 1 && /macintosh/i.test(userAgent)) {
      os = "ios";
    }

    if (!arch && os === "windows") {
      if (/arm64|aarch64|armv8|armv9/i.test(userAgent)) arch = "arm64";
      else if (/x86_64|x64|win64|wow64|amd64/i.test(userAgent)) arch = "x64";
      else if (/arm(?:32|v7)?/i.test(userAgent)) arch = "arm32";
      else if (/i[3-6]86/i.test(userAgent)) arch = "x86";
    }

    if (!arch && os === "linux") {
      if (/aarch64|arm64|armv8|armv9/i.test(userAgent)) arch = "arm64";
      else if (/x86_64|x64|amd64/i.test(userAgent)) arch = "x64";
      else if (/armv7|armhf|\barm\b/i.test(userAgent)) arch = "arm32";
      else if (/i[3-6]86/i.test(userAgent)) arch = "x86";
    }

    if (!arch && os === "macos") {
      arch = detectMacArchitectureFromRenderer();
    }

    return { os, arch: arch || null };
  }

  function platformLabel(platform) {
    const os = OS_LABELS[platform.os] || OS_LABELS.unknown;
    const arch = archName(platform.os, platform.arch);
    return arch ? `${os} · ${arch}` : os;
  }

  function archName(os, arch) {
    if (!arch) return "";
    if (arch === "universal") return "Universal";
    if (os === "macos") {
      if (arch === "arm64") return "Apple silicon";
      if (arch === "x64") return "Intel";
      if (arch === "x86") return "32-bit Intel";
      if (arch === "arm32") return "32-bit ARM";
    }
    if (arch === "x64") return "x64";
    if (arch === "arm64") return "ARM64";
    if (arch === "x86") return "x86";
    if (arch === "arm32") return "ARM32";
    return arch;
  }

  const IGNORED_ASSET_EXTENSIONS = new Set([
    "txt",
    "md",
    "sha256",
    "sha512",
    "sig",
    "asc",
    "json",
    "yml",
    "yaml",
  ]);

  function assetMatchesOs(asset, os) {
    if (!asset || !os || os === "unknown") return false;
    return Array.isArray(asset.oses) ? asset.oses.includes(os) : asset.os === os;
  }

  function classifyAsset(asset) {
    if (
      !asset ||
      typeof asset.name !== "string" ||
      typeof asset.browser_download_url !== "string" ||
      !/^https:\/\//.test(asset.browser_download_url)
    ) {
      return null;
    }

    const name = asset.name;
    const lower = name.toLowerCase();
    const extension = (lower.match(/\.([a-z0-9]+)$/) || [])[1] || "";

    if (
      IGNORED_ASSET_EXTENSIONS.has(extension) ||
      /(?:^|[-_.\s])(sha256|sha512|checksums?)(?:$|[-_.\s])/i.test(lower)
    ) {
      return null;
    }

    const isExcel = ["xlam", "xlsm", "xla"].includes(extension);
    const oses = [];
    let arch = null;

    if (isExcel) {
      oses.push("windows");
    } else {
      if (/windows|win32|win64|\.msi$|\.exe$/.test(lower)) oses.push("windows");
      if (/macos|mac os|osx|darwin|\.dmg$|\.pkg$/.test(lower)) oses.push("macos");
      if (/linux|\.appimage$|\.deb$|\.rpm$/.test(lower)) oses.push("linux");
    }

    const os = oses.length === 1 ? oses[0] : null;

    if (!isExcel) {
      if (/universal/i.test(lower)) arch = "universal";
      else if (/arm64|aarch64|armv8|armv9/i.test(lower)) arch = "arm64";
      else if (/x86[_\-]?64|x86-64|x64|amd64|win64|intel/i.test(lower)) arch = "x64";
      else if (/\barm(?:32|v7|hf)?\b/i.test(lower)) arch = "arm32";
      else if (/i[3-6]86|x86(?!_64)/i.test(lower)) arch = "x86";
    }

    let format = "other";
    if (isExcel) format = "excel";
    else if (
      ["msi", "dmg", "pkg", "appimage", "deb", "rpm", "exe", "zip"].includes(extension)
    ) {
      format = extension;
    }

    return {
      name,
      url: asset.browser_download_url,
      size: typeof asset.size === "number" ? asset.size : null,
      os,
      oses,
      arch,
      format,
    };
  }

  function formatLabel(asset) {
    const labels = {
      msi: "MSI installer",
      dmg: "DMG disk image",
      pkg: "PKG installer",
      appimage: "AppImage",
      deb: "Debian package",
      rpm: "RPM package",
      exe: "EXE installer",
      zip: "ZIP archive",
      excel: "Excel add-in",
      other: "Download",
    };
    return labels[asset.format] || "Download";
  }

  function formatShort(asset) {
    const labels = {
      msi: "MSI",
      dmg: "DMG",
      pkg: "PKG",
      appimage: "AppImage",
      deb: "DEB",
      rpm: "RPM",
      exe: "EXE",
      zip: "ZIP",
      other: "FILE",
    };
    return labels[asset.format] || "FILE";
  }

  function formatSize(bytes) {
    if (typeof bytes !== "number" || !Number.isFinite(bytes) || bytes <= 0) return "";
    if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  function buttonLabel(asset, kind) {
    if (kind === "excel" || asset.format === "excel") return "Download for Windows";
    const os = OS_LABELS[asset.os] || "Windows";
    const arch = archName(asset.os, asset.arch);
    return arch ? `Download for ${os} (${arch})` : `Download for ${os}`;
  }

  function targetLabel(asset, kind) {
    if (kind === "excel" || asset.format === "excel") return "Windows desktop Excel (.xlam)";
    const os = OS_LABELS[asset.os] || "Windows";
    const arch = archName(asset.os, asset.arch);
    return `${os}${arch ? ` ${arch}` : ""} · ${formatShort(asset)}`;
  }

  function metaKind(asset, kind) {
    if (kind === "excel" || asset.format === "excel") return "Excel add-in";
    return formatLabel(asset);
  }

  function assetName(asset) {
    if (asset.format === "excel") return "Windows desktop Excel";
    const osText =
      Array.isArray(asset.oses) && asset.oses.length > 1
        ? asset.oses.map((os) => OS_LABELS[os] || os).join(" & ")
        : OS_LABELS[asset.os] || "Other";
    return `${osText} ${archName(asset.os, asset.arch)}`.trim() || asset.name;
  }

  function preferredAsset(assets) {
    return [...assets].sort(
      (a, b) =>
        (FORMAT_ORDER[a.format] ?? 9) - (FORMAT_ORDER[b.format] ?? 9) ||
        a.name.localeCompare(b.name)
    )[0];
  }

  function selectAsset(assets, platform, kind) {
    if (!assets.length) return { status: "error" };

    if (platform.os === "unknown") {
      if (assets.length > 1) return { status: "chooser", reason: "unknown-os" };
      return { status: "unsupported", asset: assets[0], reason: "unknown-os" };
    }

    const osAssets = assets.filter((asset) => assetMatchesOs(asset, platform.os));

    if (!osAssets.length) {
      if (assets.length > 1) return { status: "chooser", reason: "no-os-asset" };
      return { status: "unsupported", asset: assets[0], reason: "no-os-asset" };
    }

    if (kind === "excel") {
      return {
        status: "matched",
        asset: osAssets.find((asset) => asset.format === "excel") || osAssets[0],
      };
    }

    if (platform.arch) {
      const exact = osAssets.filter(
        (asset) => asset.arch === platform.arch || asset.arch === "universal"
      );
      if (exact.length) return { status: "matched", asset: preferredAsset(exact) };

      // x64 under ARM64 on Windows and macOS is a common, explicitly
      // supported emulation path. Keep the warning visible when using it.
      const canUseX64Fallback =
        platform.arch === "arm64" && (platform.os === "windows" || platform.os === "macos");
      if (canUseX64Fallback) {
        const x64 = osAssets.filter((asset) => asset.arch === "x64");
        if (x64.length) {
          return { status: "fallback", asset: preferredAsset(x64), reason: "x64-fallback" };
        }
      }

      if (osAssets.length > 1) return { status: "chooser", reason: "no-arch-match" };
      return { status: "unsupported", asset: preferredAsset(osAssets), reason: "no-arch-match" };
    }

    const architectureGroups = new Set(osAssets.map((asset) => asset.arch || "unspecified"));
    if (architectureGroups.size === 1) {
      return { status: "arch-unknown", asset: preferredAsset(osAssets), reason: "arch-unknown" };
    }
    return { status: "chooser", reason: "arch-unknown" };
  }

  function hintFor(platform, result, kind, asset) {
    const who = platformLabel(platform);
    const os = OS_LABELS[platform.os] || "this operating system";

    if (platform.os === "unknown") {
      if (result.status === "chooser") {
        return "Could not detect this device. Choose a download below.";
      }
      if (kind === "excel") {
        return "Could not detect this device. This add-in requires Windows desktop Excel.";
      }
      return "Could not detect this device. Showing the default Windows download.";
    }

    if (platform.os === "ios" || platform.os === "android") {
      return `Detected ${who}. These are desktop downloads, not phone apps${
        result.status === "chooser" ? " — choose a computer package below if you need one." : "."
      }`;
    }

    if (platform.os === "chromeos") {
      return `Detected ${who}. ChromeOS is not supported${
        result.status === "chooser"
          ? " — choose a desktop package below if you need one."
          : "; the default Windows download is shown."
      }`;
    }

    if (kind === "excel") {
      if (platform.os === "windows") {
        return `Detected ${who}. Windows desktop Excel add-in.`;
      }
      return `Detected ${who}. This add-in requires Windows desktop Excel.`;
    }

    if (result.status === "matched") {
      return `Detected ${who}. Showing the matching ${formatLabel(asset)}.`;
    }

    if (result.status === "arch-unknown") {
      return `Detected ${os} · processor unknown — showing the ${targetLabel(
        asset,
        kind
      )} download.`;
    }

    if (result.status === "fallback") {
      return `Detected ${who}. No native ${archName(
        platform.os,
        platform.arch
      )} build — showing the ${targetLabel(asset, kind)} download.`;
    }

    if (result.status === "chooser") {
      if (result.reason === "arch-unknown") {
        return `Detected ${os} · processor unknown — choose a download below.`;
      }
      return `Detected ${who}. Choose the download that matches this computer.`;
    }

    if (result.status === "unsupported") {
      if (result.reason === "no-arch-match") {
        return `Detected ${who}. No matching build is published — showing the ${targetLabel(
          asset,
          kind
        )} download.`;
      }
      return `Detected ${who}. No ${os} download is published — showing the ${targetLabel(
        asset,
        kind
      )} download.`;
    }

    return "";
  }

  function setAnchorAsset(link, asset) {
    link.href = asset.url;
    link.setAttribute("download", asset.name);
    link.removeAttribute("target");
    link.removeAttribute("rel");
  }

  function setAnchorRelease(link, releasesUrl) {
    link.href = releasesUrl;
    link.removeAttribute("download");
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  }

  function buildPicker(picker, assets, platform, kind, recommended) {
    if (!picker) return;
    if (assets.length < 2) {
      picker.hidden = true;
      return;
    }

    const list = picker.querySelector("[data-download-list]");
    const count = picker.querySelector("[data-download-count]");
    const summaryTitle = picker.querySelector("summary > span:first-child");
    if (!list) return;

    const archRank = (asset) => {
      if (asset.os === "macos") {
        if (asset.arch === "arm64") return 0;
        if (asset.arch === "x64") return 1;
      }
      return ARCH_ORDER[asset.arch] ?? 9;
    };

    const sortAssets = (items) =>
      [...items].sort(
        (a, b) =>
          (OS_ORDER[a.os] ?? 9) - (OS_ORDER[b.os] ?? 9) ||
          archRank(a) - archRank(b) ||
          (FORMAT_ORDER[a.format] ?? 9) - (FORMAT_ORDER[b.format] ?? 9) ||
          a.name.localeCompare(b.name)
      );

    const osLabel = platform && OS_LABELS[platform.os] ? OS_LABELS[platform.os] : "";
    const osAssets =
      platform && platform.os && platform.os !== "unknown"
        ? assets.filter((asset) => assetMatchesOs(asset, platform.os))
        : [];
    const canFilterByOs = osAssets.length > 0 && osAssets.length < assets.length;
    const otherCount = assets.length - osAssets.length;
    let showAll = !canFilterByOs;

    let toggle = picker.querySelector("[data-download-toggle]");
    if (canFilterByOs && !toggle) {
      toggle = document.createElement("button");
      toggle.type = "button";
      toggle.className = "download-options__toggle";
      toggle.setAttribute("data-download-toggle", "");
      list.after(toggle);
    }

    const renderList = () => {
      const visible = showAll ? sortAssets(assets) : sortAssets(osAssets);
      list.replaceChildren();

      visible.forEach((asset) => {
        const isRecommended = Boolean(recommended) && recommended === asset.url;
        const link = document.createElement("a");
        link.className = "download-option";
        link.href = asset.url;
        link.setAttribute("download", asset.name);
        if (isRecommended) {
          link.classList.add("is-recommended");
          link.setAttribute("aria-current", "true");
        }

        const label = document.createElement("span");
        label.className = "download-option__label";
        label.textContent = assetName(asset);

        if (isRecommended) {
          const tag = document.createElement("span");
          tag.className = "download-option__tag";
          tag.textContent = "Best match";
          label.appendChild(tag);
        }

        const meta = document.createElement("span");
        meta.className = "download-option__meta";
        meta.textContent = [formatLabel(asset), formatSize(asset.size)].filter(Boolean).join(" · ");

        link.append(label, meta);
        list.appendChild(link);
      });

      if (summaryTitle) {
        summaryTitle.textContent =
          !showAll && osLabel ? `${osLabel} downloads` : "All downloads";
      }
      if (count) {
        count.textContent = `${visible.length} ${visible.length === 1 ? "file" : "files"}`;
      }
      if (toggle) {
        if (canFilterByOs) {
          toggle.hidden = false;
          toggle.setAttribute("aria-expanded", String(showAll));
          toggle.textContent = showAll
            ? `Show ${osLabel} only`
            : `Show other operating systems (+${otherCount})`;
        } else {
          toggle.hidden = true;
        }
      }
    };

    if (toggle) {
      toggle.onclick = () => {
        showAll = !showAll;
        renderList();
      };
    }

    renderList();
    picker.hidden = false;
  }

  function applyDownloadState(container, platform, kind, result, assets, tag, repo) {
    const primary = container.querySelector("[data-download-primary]");
    if (!primary) return;

    const primaryLabel = primary.querySelector("[data-download-label]");
    const arrow = primary.querySelector(".btn__arrow");
    const hint = container.querySelector("[data-download-device]");
    const picker = container.querySelector("[data-download-options]");
    const targets = container.querySelectorAll("[data-download-target]");
    const kinds = container.querySelectorAll("[data-download-meta-kind]");
    const versions = container.querySelectorAll("[data-release-version]");
    const links = Array.from(container.querySelectorAll("[data-release-link]"));
    const releasesUrl = repo ? `https://github.com/${repo}/releases/latest` : "";
    let targetText = "";
    let kindText = "";
    let hintText = "";
    let recommended = null;

    if (result.status === "error") {
      links.forEach((link) => {
        if (releasesUrl) setAnchorRelease(link, releasesUrl);
      });
      primary.classList.remove("btn--download");
      if (primaryLabel) primaryLabel.textContent = "View latest release";
      if (arrow) arrow.textContent = "↗";
      primary.setAttribute("aria-label", "View the latest release on GitHub");
      targetText = "Latest release";
      kindText = "GitHub releases";
      hintText = `${
        platform.os === "unknown" ? "" : `Detected ${platformLabel(platform)}. `
      }Release details could not be loaded — the button opens the latest release.`;
      versions.forEach((node) => (node.textContent = "Latest"));
      if (picker) picker.hidden = true;
    } else if (result.status === "chooser") {
      links.forEach((link) => {
        if (link !== primary && releasesUrl) setAnchorRelease(link, releasesUrl);
      });
      primary.href = "#download-options";
      primary.removeAttribute("download");
      primary.removeAttribute("target");
      primary.removeAttribute("rel");
      primary.classList.remove("btn--download");
      if (primaryLabel) primaryLabel.textContent = "Choose your download";
      if (arrow) arrow.textContent = "↘";
      primary.setAttribute("aria-label", "Choose the download that matches this computer");
      targetText = "Choose a download";
      kindText = "Multiple downloads";
      hintText = hintFor(platform, result, kind, null);
      if (tag) versions.forEach((node) => (node.textContent = tag));
      if (picker && !["ios", "android", "chromeos"].includes(platform.os)) {
        picker.open = true;
      }
    } else {
      const asset = result.asset;
      if (!asset) return;

      links.forEach((link) => setAnchorAsset(link, asset));
      recommended = asset.url;
      primary.classList.add("btn--download");
      if (primaryLabel) primaryLabel.textContent = buttonLabel(asset, kind);
      if (arrow) arrow.textContent = "↓";
      primary.setAttribute(
        "aria-label",
        `${buttonLabel(asset, kind)}: ${asset.name}`
      );
      targetText = targetLabel(asset, kind);
      kindText = metaKind(asset, kind);
      hintText = hintFor(platform, result, kind, asset);
      if (tag) versions.forEach((node) => (node.textContent = tag));
    }

    targets.forEach((node) => (node.textContent = targetText));
    kinds.forEach((node) => (node.textContent = kindText));

    if (hint) {
      hint.hidden = false;
      hint.textContent = hintText;
    }

    if (result.status !== "error" && result.status !== "chooser") {
      buildPicker(picker, assets, platform, kind, recommended);
    } else if (result.status === "chooser") {
      buildPicker(picker, assets, platform, kind, null);
    }
  }

  function fetchLatestRelease(repo) {
    return window
      .fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
        headers: { Accept: "application/vnd.github+json" },
        credentials: "omit",
      })
      .then((response) => {
        if (!response.ok) throw new Error(`GitHub release request failed: ${response.status}`);
        return response.json();
      });
  }

  const platformPromise = detectPlatform().catch(() => ({ os: "unknown", arch: null }));
  const downloadContainers = document.querySelectorAll(
    "[data-release-repo], [data-download-static]"
  );

  downloadContainers.forEach((container) => {
    const primary = container.querySelector("[data-download-primary]");
    if (!primary) return;

    const hint = container.querySelector("[data-download-device]");
    if (hint) {
      hint.hidden = false;
      hint.textContent = "Detecting this device…";
    }

    const repo = (container.dataset.releaseRepo || "").trim();
    const kind = (container.dataset.releaseKind || "desktop").trim();
    const staticMode = container.hasAttribute("data-download-static") || !repo;

    if (staticMode) {
      platformPromise.then((platform) => {
        const asset = classifyAsset({
          name: primary.getAttribute("download") || "download.xlam",
          browser_download_url: primary.href,
          size: null,
        });
        const assets = asset ? [asset] : [];
        const result = selectAsset(assets, platform, kind);
        applyDownloadState(container, platform, kind, result, assets, "", "");
      });
      return;
    }

    Promise.all([
      platformPromise,
      fetchLatestRelease(repo).catch((error) => ({ error })),
    ]).then(([platform, release]) => {
      if (!release || release.error) {
        applyDownloadState(container, platform, kind, { status: "error" }, [], "", repo);
        return;
      }

      const assets = (Array.isArray(release.assets) ? release.assets : [])
        .map(classifyAsset)
        .filter(Boolean);
      const tag = typeof release.tag_name === "string" ? release.tag_name.trim() : "";

      if (!assets.length) {
        applyDownloadState(container, platform, kind, { status: "error" }, [], "", repo);
        return;
      }

      const result = selectAsset(assets, platform, kind);
      applyDownloadState(container, platform, kind, result, assets, tag, repo);
    });
  });
})();
