(function () {
  const { metro, patcher } = vendetta;
  const { findByProps, findByName, findByStoreName } = metro;
  const { React, ReactNative } = metro.common;
  const { Pressable } = ReactNative;
  const patches = [];
  const toast = (m) => { try { vendetta.ui.toasts.showToast(m); } catch (e) {} };
  const CDN = "https://cdn.discordapp.com/";

  function open(url, ev) {
    const go = (w, h) => {
      try { const H = findByProps("hideActionSheet"); H && H.hideActionSheet(); } catch (e) {}
      try {
        findByProps("openMediaModal").openMediaModal({
          initialSources: [{
            uri: url, sourceURI: url, width: w, height: h,
            guildId: findByStoreName("SelectedGuildStore").getGuildId(),
            channelId: findByStoreName("SelectedChannelStore").getChannelId(),
          }],
          initialIndex: 0,
          originLayout: { x: (ev && ev.pageX) || 0, y: (ev && ev.pageY) || 0, width: 0, height: 0, resizeMode: "fill" },
        });
      } catch (e) { toast("PL: " + e.message); }
    };
    ReactNative.Image.getSize(url, go, () => go(1024, 1024));
  }

  function wrap(res, onPress, onLongPress) {
    if (!res) return res;
    const style = res.props && res.props.style;
    return React.createElement(Pressable, { style: style, onPress: onPress, onLongPress: onLongPress },
      React.cloneElement(res, { style: undefined }));
  }

  const ext = (h) => (h && h.startsWith("a_") ? "gif" : "png");

  function onLoad() {
    try {
      const HeaderAvatar = findByName("HeaderAvatar", false);
      patches.push(patcher.after("default", HeaderAvatar, (args, res) => {
        const props = args[0] || {};
        const user = props.user;
        if (!user) return res;
        let url = user.getAvatarURL && user.getAvatarURL(false, 4096, true);
        if (!url || typeof url === "number")
          url = CDN + "embed/avatars/" + Number((BigInt(user.id) >> 22n) % 6n) + ".png";
        url = url.replace(".webp", ".png");
        const gid = props.guildId || findByStoreName("SelectedGuildStore").getGuildId();
        const member = gid && findByStoreName("GuildMemberStore").getMember(gid, user.id);
        const gUrl = member && member.avatar
          ? CDN + "guilds/" + gid + "/users/" + user.id + "/avatars/" + member.avatar + "." + ext(member.avatar) + "?size=4096"
          : null;
        return wrap(res, (e) => open(url, e.nativeEvent), gUrl ? (e) => open(gUrl, e.nativeEvent) : undefined);
      }));
    } catch (e) { toast("PL: avatar ✗"); }

    try {
      const ProfileBanner = findByName("ProfileBanner", false);
      patches.push(patcher.after("default", ProfileBanner, (args, res) => {
        const src = args[0] && args[0].bannerSource;
        const uri = src && src.uri;
        if (!uri) return res;
        const url = uri.replace(/\?size=\d+/, "?size=4096").replace(".webp", ".png");
        return wrap(res, (e) => open(url, e.nativeEvent));
      }));
    } catch (e) { toast("PL: banner ✗"); }

    const names = ["GuildBanner", "GuildProfileBanner", "GuildProfileHeader", "GuildHeader", "GuildIcon", "GuildProfileAvatar"];
    const found = names.filter((n) => { try { return !!findByName(n, false); } catch (e) { return false; } });
    toast("PL found: " + (found.join(", ") || "none"));
  }

  function onUnload() {
    patches.forEach((u) => { try { u(); } catch (e) {} });
    patches.length = 0;
  }

  return { onLoad, onUnload };
})()
