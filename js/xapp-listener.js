
/**
 * ElectroVia xApp listener for Cognigy Click-to-Call Widget.
 *
 * Integration:
 *   const widget = await window.initWebRTCWidget(VOICE_GATEWAY_ENDPOINT);
 *   window.attachElectroViaXAppListener(widget);
 *
 * Expected Cognigy SIP INFO message:
 * {
 *   "text": "",
 *   "data": {
 *     "action": "open_xapp",
 *     "url": "https://...nicecxone.com/..."
 *   }
 * }
 */

(function (global) {
  "use strict";

  const DEFAULT_CONFIG = {
    notificationId: "xapp-notification",
    linkId: "open-xapp-link",
    allowedHostSuffix: ".nicecxone.com"
  };

  /**
   * Register Cognigy WebRTC event listeners.
   */
  function attachElectroViaXAppListener(widget, options) {
    if (!widget || typeof widget.on !== "function") {
      console.error(
        "ElectroVia: Cognigy widget instance is unavailable."
      );
      return false;
    }

    const config = Object.assign({}, DEFAULT_CONFIG, options || {});

    console.log("ElectroVia: registering xApp listener...");

    widget.on("newRTCSession", function (session) {
      if (!session || typeof session.on !== "function") {
        console.warn("ElectroVia: invalid RTC session.");
        return;
      }

      console.log("ElectroVia: voice session listener attached.");

      session.on("newInfo", function (event) {
        if (!event) return;

        const { originator, info } = event;

        if (originator !== "remote" || !info?.body) {
          return;
        }

        console.log("ElectroVia: received Cognigy INFO:", info.body);

        try {
          const message = JSON.parse(info.body);

          // Support both raw JSON and widget data wrapper.
          const data = message.data || message;

          if (
            data.action === "open_xapp" ||
            data.type === "OPEN_XAPP"
          ) {
            console.log("ElectroVia: open_xapp action detected.");

            // FIX: Call revealXApp instead of undefined showXApp.
            revealXApp(data.url, config);
          } else {
            console.log(
              "ElectroVia: INFO message does not contain an xApp action.",
              data
            );
          }
        } catch (error) {
          console.error(
            "ElectroVia: unable to process Cognigy INFO message:",
            error
          );
        }
      });
    });

    return true;
  }

  /**
   * Validate and display the xApp URL.
   */
  function revealXApp(rawUrl, config) {
    if (typeof rawUrl !== "string" || !rawUrl.trim()) {
      console.warn("ElectroVia: xApp URL is missing.");
      return;
    }

    let url;

    try {
      url = new URL(rawUrl);
    } catch (error) {
      console.warn("ElectroVia: invalid xApp URL:", rawUrl);
      return;
    }

    // Only allow HTTPS URLs from the Cognigy domain.
    const allowedHost = config.allowedHostSuffix;

    if (
      url.protocol !== "https:" ||
      !url.hostname.endsWith(allowedHost) ||
      url.hostname === allowedHost.substring(1)
    ) {
      console.warn(
        "ElectroVia: rejected xApp URL host:",
        url.hostname
      );
      return;
    }

    const notification = document.getElementById(
      config.notificationId
    );

    const link = document.getElementById(config.linkId);

    if (!notification || !link) {
      console.error(
        "ElectroVia: xApp notification elements are missing from index.html.",
        {
          notificationFound: !!notification,
          linkFound: !!link
        }
      );
      return;
    }

    link.href = url.href;
    notification.hidden = false;
    notification.setAttribute("aria-live", "polite");

    notification.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

    console.log(
      "ElectroVia: xApp notification displayed successfully.",
      url.href
    );
  }

  // Expose listener globally.
  global.attachElectroViaXAppListener =
    attachElectroViaXAppListener;

})(window);
