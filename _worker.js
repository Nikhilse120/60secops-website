const downloadName = /^\/downloads\/(intel-amt-setup|proxmox-docker-portainer-commands|wsl2-ubuntu-commands|windows11-boot-repair|nextcloud-proxmox|windows11-c-drive-cleanup|windows-update-troubleshooting|windows-repair-commands|windows11-usb-installation|inaccessible-boot-device)\.(pdf|docx|txt)$/;

const pageNames = new Map([
  ["/", "Homepage"],
  ["/blog/", "Blog"],
  ["/downloads/", "Downloads"],
  ["/videos/", "Video catalog"],
  ["/blog/windows-11-boot-repair/", "Windows 11 won’t boot? Diagnose and repair startup without resetting"],
  ["/blog/nextcloud-proxmox/", "Install Nextcloud on Proxmox with NextcloudPi (LXC)"],
  ["/blog/windows-11-c-drive-full/", "C Drive Full? Find hidden files and safely free up space in Windows 11"],
  ["/blog/docker-portainer-proxmox/", "Install Docker and Portainer on Proxmox using an Ubuntu VM"],

  ["/guides/intel-amt/", "Intel AMT guide"],
]);

export default {
  async fetch(request, env, context) {
    const url = new URL(request.url);
    const asset = await env.ASSETS.fetch(request);
    if (request.method !== "GET" || asset.status !== 200 || request.headers.has("Range") ||
        /prefetch|prerender/i.test(request.headers.get("Sec-Purpose") || request.headers.get("Purpose") || "")) {
      return asset;
    }

    const file = downloadName.exec(url.pathname);
    if (file && url.searchParams.get("download") === "1") {
      if (env.RESEND_API_KEY && env.ALERT_EMAIL_FROM && env.ALERT_EMAIL_TO) {
        context.waitUntil(sendAlert(env, "Download", file[0].split("/").pop(), 1));
      }
      const response = new Response(asset.body, asset);
      response.headers.set("Content-Disposition", `attachment; filename="${file[1]}.${file[2]}"`);
      response.headers.set("Cache-Control", "no-store");
      return response;
    }

    const page = pageNames.get(url.pathname);
    if (page && env.ALERT_PAGE_VIEWS === "true" &&
        env.RESEND_API_KEY && env.ALERT_EMAIL_FROM && env.ALERT_EMAIL_TO &&
        request.headers.get("Sec-Fetch-Mode") === "navigate") {
      context.waitUntil(sendAlert(env, "Page visit", page, 15));
    }
    return asset;
  },
};

async function sendAlert(env, event, name, minutes) {
  const interval = minutes * 60_000;
  const bucket = Math.floor(Date.now() / interval);
  const timestamp = new Date(bucket * interval).toISOString();
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `60secops/${event.replaceAll(" ", "-")}/${name.replaceAll(" ", "-")}/${bucket}`,
      },
      body: JSON.stringify({
        from: env.ALERT_EMAIL_FROM,
        to: [env.ALERT_EMAIL_TO],
        subject: `60SecOps ${event.toLowerCase()} — ${name}`,
        text: `${event}: ${name}\nTime window starts at ${timestamp} (UTC).`,
      }),
    });
    if (!response.ok) console.warn("60SecOps alert delivery status", response.status);
  } catch {
    console.warn("60SecOps alert delivery unavailable");
  }
}
