import * as api from '../api.js';
import { state } from '../state.js';
import { topBar, navBar, avatarImg, combinedGameResults, wireCombinedGameResults, iconCamera, iconDrag, iconClose, iconPlus, iconChevronDown, iconSearch } from '../components.js';
import { esc, toast, qs, qsa, debounce, placeholderCover, igdbSized, enableSwipeToDismiss } from '../utils.js';
import { changePassword, changeEmail, signOut } from '../auth.js';
import { openAvatarCropModal } from './avatar-crop.js';
import { invalidateProfileBundleCache } from './profile-view.js';
import { openPsnImportSheet } from './psn-import-sheet.js';
import { VAPID_PUBLIC_KEY } from '../config.js';

export function renderSettingsView(root) {
  const p = state.profile;
  // Local working copy of favorites (game rows), reordered/edited in
  // memory and only persisted to Supabase when "Save favorites" is hit.
  let favorites = [];

  root.innerHTML = topBar('Settings', { back: true }) + `
    <div class="view-body settings2" id="settings-body">

      <label class="settings-search" aria-label="Search settings">
        ${iconSearch()}
        <input id="settings-search" type="search" autocomplete="off" placeholder="Search settings">
      </label>

      <section class="set-account" data-settings-search="profile account name username email bio photo edit">
        <div class="avatar-upload__preview set-account__avatar" id="avatar-preview">${avatarImg(p, 64)}</div>
        <div class="set-account__meta">
          <h2 class="set-account__name">${esc(p.display_name || p.username || 'You')}</h2>
          <p class="set-account__handle">@${esc(p.username || '')}</p>
        </div>
        <label class="set-account__photo">
          ${iconCamera()}<span>Edit</span>
          <input type="file" accept="image/*" id="avatar-file" class="sr-only-file-input">
        </label>
      </section>

      <section class="settings-account-hub" data-settings-search="account security personal details email password profile privacy">
        <span class="settings-account-hub__mark">P</span>
        <span><b>Your PlayThruu account</b><small>Profile, security and personal details</small></span>
        <span class="settings-account-hub__chev">›</span>
      </section>

      <p class="set-group__title">Your account</p>
      <div class="set-card" data-settings-search="profile display name email bio save">
        <form class="set-form" id="info-form">
          <label class="set-field"><span class="set-field__label">Display name</span><input name="display_name" value="${esc(p.display_name || '')}" maxlength="40" placeholder="Your name"></label>
          <label class="set-field"><span class="set-field__label">Email</span><input name="email" type="email" value="${esc(state.user?.email || '')}" placeholder="you@example.com"></label>
          <label class="set-field"><span class="set-field__label">Bio</span><textarea name="bio" rows="3" maxlength="200" placeholder="A line about you">${esc(p.bio || '')}</textarea></label>
          <button type="submit" class="btn btn--accent btn--block">Save profile</button>
        </form>
      </div>

      <p class="set-group__title">How you use PlayThruu</p>
      <div class="set-card set-card--pad" data-settings-search="favourite games favorites top 3">
        <div id="favorites-list" class="favorites-list"><div class="spinner"></div></div>
        <button type="button" class="btn btn--accent btn--block" id="save-favorites" style="display:none">Save favourites</button>
      </div>

      <p class="set-group__title">Connected experiences</p>
      <div class="set-card set-card--pad" data-settings-search="connected accounts playstation psn library sync">
        <div id="connected-accounts-list"><div class="spinner"></div></div>
      </div>

      <button type="button" class="set-group__toggle" id="notif-group" aria-expanded="false" aria-controls="notif-collapse" data-settings-search="notifications follows likes comments messages sound push">
        <span>Notifications</span>
        <span class="set-group__chev">${iconChevronDown()}</span>
      </button>
      <div class="set-collapse" id="notif-collapse" data-open="false">
        <div class="set-collapse__inner">
          <div class="set-card" id="notif-prefs">
            <div class="set-toggle">
              <span class="set-toggle__label"><b>Follows</b><span>When someone follows you</span></span>
              <label class="set-switch"><input type="checkbox" data-pref="follow"><span class="set-switch__track"></span></label>
            </div>
            <div class="set-toggle">
              <span class="set-toggle__label"><b>Likes</b><span>When someone likes your review</span></span>
              <label class="set-switch"><input type="checkbox" data-pref="like"><span class="set-switch__track"></span></label>
            </div>
            <div class="set-toggle">
              <span class="set-toggle__label"><b>Comments</b><span>When someone comments on your review</span></span>
              <label class="set-switch"><input type="checkbox" data-pref="comment"><span class="set-switch__track"></span></label>
            </div>
            <div class="set-toggle">
              <span class="set-toggle__label"><b>Messages</b><span>When someone sends you a message</span></span>
              <label class="set-switch"><input type="checkbox" data-pref="message"><span class="set-switch__track"></span></label>
            </div>
            <div class="set-toggle">
              <span class="set-toggle__label"><b>Sound</b><span>Ring with your phone's own notification tone</span></span>
              <label class="set-switch"><input type="checkbox" data-pref="sound"><span class="set-switch__track"></span></label>
            </div>
            <div class="set-toggle">
              <span class="set-toggle__label"><b>Push notifications</b><span id="push-hint">Get notified on this device</span></span>
              <label class="set-switch"><input type="checkbox" data-pref="push" id="push-toggle"><span class="set-switch__track"></span></label>
            </div>
          </div>
          <p class="set-hint">Switching one off stops it being recorded at all, so it won't ring, badge or show up in your notifications.</p>
        </div>
      </div>

      <p class="set-group__title">Who can see your content</p>
      <div class="set-card" data-settings-search="privacy comments reviews comment permission anyone friends only me no one">
        <form class="set-form" id="privacy-form">
          <label class="set-field">
            <span class="set-field__label">Who can comment on my reviews</span>
            <select name="comment_permission">
              <option value="anyone" ${p.comment_permission === 'anyone' ? 'selected' : ''}>Anyone</option>
              <option value="friends" ${p.comment_permission === 'friends' ? 'selected' : ''}>Friends (people I follow back)</option>
              <option value="only_me" ${p.comment_permission === 'only_me' ? 'selected' : ''}>Only me</option>
              <option value="no_one" ${p.comment_permission === 'no_one' ? 'selected' : ''}>No one</option>
            </select>
          </label>
          <button type="submit" class="btn btn--accent btn--block">Save privacy</button>
        </form>
        <p class="set-hint">Controls who's allowed to leave a comment on your reviews.</p>
      </div>

      <p class="set-group__title">How others can interact with you</p>
      <div class="set-card set-card--pad" data-settings-search="blocked restricted block restrict users">
        <div id="moderation-list"><div class="spinner"></div></div>
      </div>

      <p class="set-group__title">How you log in</p>
      <div class="set-card" data-settings-search="security password current password new password log out logout">
        <form class="set-form" id="password-form">
          <label class="set-field"><span class="set-field__label">Current password</span><input name="current" type="password" autocomplete="current-password" required></label>
          <label class="set-field"><span class="set-field__label">New password</span><input name="next" type="password" autocomplete="new-password" required minlength="6"></label>
          <button type="submit" class="btn btn--ghost btn--block">Change password</button>
        </form>
        <button type="button" class="set-rowbtn" id="logout-btn">Log out</button>
      </div>

      <p class="set-group__title set-group__title--danger">Danger zone</p>
      <div class="set-card" data-settings-search="danger delete account remove diary reviews ratings lists follows">
        <button type="button" class="set-rowbtn set-rowbtn--danger" id="delete-account-btn">Delete my account</button>
        <p class="set-hint">Removes your account and everything attached to it — your diary, reviews, ratings, lists and follows. This cannot be undone.</p>
      </div>

      <p class="set-credit">Game data via <a href="https://www.igdb.com" target="_blank" rel="noopener">IGDB.com</a> · Playthruu</p>
    </div>` + navBar('');

  const body = qs('#settings-body', root);

  // Instagram-style settings search: filtering is local and never changes
  // any saved settings. Category labels follow the visible rows so search
  // results stay compact rather than leaving empty headings behind.
  const settingsSearch = qs('#settings-search', body);
  const searchableSettings = qsa('[data-settings-search]', body);
  settingsSearch?.addEventListener('input', () => {
    const query = settingsSearch.value.trim().toLowerCase();
    searchableSettings.forEach((item) => {
      item.hidden = !!query && !item.dataset.settingsSearch.includes(query);
    });
    qsa('.set-group__title', body).forEach((title) => {
      const next = title.nextElementSibling;
      title.hidden = !!query && !!next?.hidden;
    });
  });

  // ---- notifications ----
  // The switches are painted from the saved prefs, then every change
  // writes the WHOLE object back. A per-key patch would be nicer over
  // the wire but jsonb has no partial update through PostgREST, and the
  // object is six booleans - reading it back and re-sending it is both
  // simpler and immune to a stale key silently surviving.
  let prefs = { ...api.NOTIFICATION_PREF_DEFAULTS };

  function paintPrefs() {
    qsa('#notif-prefs input[data-pref]', body).forEach((input) => {
      input.checked = !!prefs[input.dataset.pref];
    });
    const hint = qs('#push-hint', body);
    if (!hint) return;
    if (!('Notification' in window)) {
      hint.textContent = "This browser can't show notifications";
      const t = qs('#push-toggle', body);
      if (t) t.disabled = true;
    } else if (Notification.permission === 'denied') {
      hint.textContent = 'Blocked in your browser settings';
    } else if (!VAPID_PUBLIC_KEY) {
      // Honest about the limit rather than promising delivery the app
      // cannot make: without a VAPID key there is no push service
      // subscription, so these only arrive while Playthruu is running.
      hint.textContent = 'While Playthruu is open or in the background';
    } else {
      hint.textContent = 'Get notified on this device';
    }
  }

  async function loadPrefs() {
    try {
      prefs = await api.getNotificationPrefs(state.user.id);
    } catch {
      // Fall back to the defaults already in `prefs` rather than
      // leaving every switch visually off, which would read as "you
      // have turned everything off" instead of "this did not load".
    }
    paintPrefs();
  }

  async function savePrefs() {
    try {
      prefs = await api.saveNotificationPrefs(state.user.id, prefs);
      // app.js caches these for the realtime handler that decides
      // whether to play the coin - tell it what changed.
      window.dispatchEvent(new CustomEvent('notifications:prefs', { detail: prefs }));
    } catch (err) {
      toast("Couldn't save that: " + err.message);
      await loadPrefs();
    }
  }

  // The push service wants the key as raw bytes, and ships it as
  // base64url - which atob does not accept, hence the padding and the
  // two character swaps.
  function urlBase64ToUint8Array(base64) {
    const padded = (base64 + '='.repeat((4 - (base64.length % 4)) % 4))
      .replace(/-/g, '+').replace(/_/g, '/');
    const raw = atob(padded);
    return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
  }

  async function enablePush() {
    if (!('Notification' in window)) throw new Error('This browser has no notification support');
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') throw new Error('Permission was not granted');
    // Without a VAPID key there is nothing to subscribe TO; permission
    // alone is still worth having, since it lets the running app raise a
    // system notification instead of only a badge.
    if (!VAPID_PUBLIC_KEY || !('serviceWorker' in navigator)) return;
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
    await api.savePushSubscription(state.user.id, sub);
  }

  async function disablePush() {
    if (!('serviceWorker' in navigator)) return;
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.getSubscription();
      if (sub) {
        await api.deletePushSubscription(sub.endpoint);
        await sub.unsubscribe();
      }
    } catch {
      // Losing the local subscription is not worth failing the toggle
      // over - the pref is off either way, and a stale row is harmless.
    }
  }

  body.addEventListener('change', async (e) => {
    const input = e.target.closest('#notif-prefs input[data-pref]');
    if (!input) return;
    const key = input.dataset.pref;
    const want = input.checked;

    if (key === 'push' && want) {
      try {
        await enablePush();
      } catch (err) {
        input.checked = false;
        toast('Notifications not enabled: ' + err.message);
        paintPrefs();
        return;
      }
    } else if (key === 'push' && !want) {
      await disablePush();
    }

    prefs[key] = want;
    await savePrefs();
    paintPrefs();
  });

  // Six switches is a lot of vertical space for something most people
  // set once, and it sat between Connected accounts and Privacy pushing
  // both far down the page. Folded away by default; the group header is
  // the control. Animated by grid rows rather than max-height so the
  // open height is the content's real height and never a guess that
  // clips the last switch.
  const notifGroup = qs('#notif-group', body);
  const notifCollapse = qs('#notif-collapse', body);
  notifGroup?.addEventListener('click', () => {
    const open = notifCollapse.dataset.open !== 'true';
    notifCollapse.dataset.open = String(open);
    notifGroup.setAttribute('aria-expanded', String(open));
  });

  loadPrefs();

  // ---- blocked & restricted accounts ----
  const modRow = (pr, action, convoId) => `
    <div class="mod-row">
      ${avatarImg(pr, 36)}
      <div class="mod-row__meta"><b>${esc(pr.display_name || pr.username)}</b><span>@${esc(pr.username)}</span></div>
      <button type="button" class="btn btn--ghost mod-row__btn" data-mod="${action}" data-user="${esc(pr.id)}"${convoId ? ` data-convo="${esc(convoId)}"` : ''}>${action === 'unblock' ? 'Unblock' : 'Unrestrict'}</button>
    </div>`;
  async function loadModeration() {
    const el = qs('#moderation-list', body);
    try {
      const [blockedSet, restricted] = await Promise.all([
        api.getBlockedIds(),
        api.getRestrictedUsers(state.user.id),
      ]);
      const blocked = blockedSet.size ? await api.getProfilesByIds([...blockedSet]) : [];
      if (!blocked.length && !restricted.length) {
        el.innerHTML = `<p class="set-hint" style="margin:0">You haven't blocked or restricted anyone.</p>`;
        return;
      }
      el.innerHTML =
        (blocked.length ? `<p class="mod-sub">Blocked</p>${blocked.map((pr) => modRow(pr, 'unblock')).join('')}` : '') +
        (restricted.length ? `<p class="mod-sub">Restricted</p>${restricted.map((r) => modRow(r.other, 'unrestrict', r.conversationId)).join('')}` : '');
      qsa('[data-mod]', el).forEach((btn) => {
        btn.addEventListener('click', async () => {
          btn.disabled = true;
          try {
            if (btn.dataset.mod === 'unblock') {
              await api.unblockUser(btn.dataset.user);
              api.invalidateBlockedCache();
            } else {
              await api.setConversationPref(state.user.id, btn.dataset.convo, { restricted: false });
            }
            btn.closest('.mod-row').remove();
            if (!qs('.mod-row', el)) loadModeration();
          } catch (err) { toast(err.message || 'Could not update that.', 'error'); btn.disabled = false; }
        });
      });
    } catch (err) {
      el.innerHTML = `<p class="set-hint" style="margin:0">Couldn't load: ${esc(err.message)}</p>`;
    }
  }
  loadModeration();

  // ---- connected accounts (PlayStation) ----
  // The four DualShock/DualSense face buttons — same abstraction used
  // on the game page's "Where to play" row, so PlayStation reads as the
  // same mark everywhere in the app rather than two different logos.
  const iconPsn = () => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.6l2.8 4.9H9.2z"/><circle cx="18.6" cy="12" r="2.15"/><path d="M9.9 16.6l4.2 4.2M14.1 16.6l-4.2 4.2"/><rect x="3.65" y="9.85" width="4.3" height="4.3" rx="0.3"/></svg>`;

  function connectedRowHtml(account) {
    return `
      <div class="conn-row">
        <span class="conn-row__icon">${iconPsn()}</span>
        <div class="conn-row__meta"><b>PlayStation</b><span>${esc(account.handle)}</span></div>
        <button type="button" class="btn btn--ghost conn-row__btn" id="psn-resync-btn">Re-sync</button>
        <button type="button" class="btn btn--ghost conn-row__btn" id="psn-disconnect-btn">Disconnect</button>
      </div>
      <p class="set-hint conn-note">Your library is read from PlayStation’s own records, so it’s only ever as complete as they are — a game can go missing, and a remaster is sometimes mistaken for the original. Anything imported can be edited or deleted like any other entry.</p>`;
  }
  function disconnectedRowHtml() {
    return `
      <form class="conn-connect" id="psn-connect-form">
        <span class="conn-row__icon">${iconPsn()}</span>
        <input type="text" name="onlineId" placeholder="Your PSN online ID" autocomplete="off" required>
        <button type="submit" class="btn btn--accent">Connect</button>
      </form>`;
  }

  async function loadConnectedAccounts() {
    const el = qs('#connected-accounts-list', body);
    try {
      const accounts = await api.getConnectedAccounts(state.user.id);
      const psn = accounts.find((a) => a.platform === 'psn');
      el.innerHTML = psn ? connectedRowHtml(psn) : disconnectedRowHtml();
      wireConnectedAccounts(psn);
    } catch (err) {
      el.innerHTML = `<p class="set-hint" style="margin:0">Couldn't load: ${esc(err.message)}</p>`;
    }
  }

  // Nothing reaches the diary without being shown first. The library
  // itself is already in by this point; this only decides what becomes a
  // diary entry.
  function reviewImport(result, verb) {
    const base = `${verb} — ${result.matched} of ${result.total} games matched.`;
    if (!result.candidates?.length) { toast(base, 'success'); return; }
    openPsnImportSheet({
      candidates: result.candidates,
      onDone: ({ logged }) => {
        invalidateProfileBundleCache(state.user.id);
        toast(logged ? `${base} ${logged} added to your diary.` : base, 'success');
      },
    });
  }

  function wireConnectedAccounts(psn) {
    const form = qs('#psn-connect-form', body);
    if (form) {
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const onlineId = new FormData(e.target).get('onlineId')?.trim();
        if (!onlineId) return;
        const btn = qs('button[type="submit"]', form);
        const input = qs('input', form);
        btn.disabled = true; input.disabled = true; btn.textContent = 'Connecting…';
        try {
          const result = await api.connectPsnAccount(state.user.id, onlineId);
          invalidateProfileBundleCache(state.user.id);
          loadConnectedAccounts();
          reviewImport(result, 'Connected');
        } catch (err) {
          toast(err.message || 'Could not connect that account.', 'error');
          btn.disabled = false; input.disabled = false; btn.textContent = 'Connect';
        }
      });
      return;
    }
    const resyncBtn = qs('#psn-resync-btn', body);
    resyncBtn?.addEventListener('click', async () => {
      resyncBtn.disabled = true; resyncBtn.textContent = 'Syncing…';
      try {
        const result = await api.connectPsnAccount(state.user.id, psn.handle);
        invalidateProfileBundleCache(state.user.id);
        loadConnectedAccounts();
        reviewImport(result, 'Synced');
      } catch (err) {
        toast(err.message || 'Could not sync.', 'error');
        resyncBtn.disabled = false; resyncBtn.textContent = 'Re-sync';
      }
    });
    const disconnectBtn = qs('#psn-disconnect-btn', body);
    disconnectBtn?.addEventListener('click', async () => {
      // Same confirm() the account-deletion flow below uses — this is a
      // much smaller action (unlinking, not deleting anything of the
      // user's own), but it does remove the imported library, so it
      // still deserves a real "are you sure" rather than firing instantly.
      if (!confirm('Disconnect PlayStation? Your imported library will be removed — you can reconnect any time.')) return;
      disconnectBtn.disabled = true;
      try {
        await api.disconnectPsnAccount(state.user.id);
        invalidateProfileBundleCache(state.user.id);
        toast('PlayStation disconnected.', 'success');
        loadConnectedAccounts();
      } catch (err) {
        toast(err.message || 'Could not disconnect.', 'error');
        disconnectBtn.disabled = false;
      }
    });
  }
  loadConnectedAccounts();

  // ---- avatar upload ----
  // The crop step (opened before anything uploads) is what guarantees
  // every avatar_url actually IS square — previously the raw picked
  // file went straight to storage, whatever its real aspect ratio was.
  qs('#avatar-file', body).addEventListener('change', async (e) => {
    const file = e.target.files[0];
    e.target.value = ''; // lets picking the exact same file again re-fire change
    if (!file) return;
    const cropped = await openAvatarCropModal(file);
    if (!cropped) return; // user cancelled — original avatar untouched
    const preview = qs('#avatar-preview', body);
    const prevHtml = preview.innerHTML;
    preview.innerHTML = '<div class="spinner"></div>';
    try {
      const squareFile = new File([cropped], 'avatar.jpg', { type: 'image/jpeg' });
      const url = await api.uploadAvatar(state.user.id, squareFile);
      const updated = await api.updateProfile(state.user.id, { avatar_url: url });
      state.profile = updated;
      preview.innerHTML = avatarImg(updated, 84);
      toast('Profile photo updated.', 'success');
    } catch (err) {
      preview.innerHTML = prevHtml;
      toast(err.message || 'Could not upload that photo. Try again in a moment.', 'error');
    }
  });

  // ---- personal info ----
  qs('#info-form', body).addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const newEmail = form.get('email')?.trim();
    const profileUpdates = {
      display_name: form.get('display_name')?.trim() || null,
      bio: form.get('bio')?.trim() || null,
    };
    const btn = qs('button[type="submit"]', e.target);
    btn.disabled = true;
    btn.textContent = 'Saving…';
    try {
      if (newEmail && newEmail !== state.user.email) {
        await changeEmail(newEmail);
        toast('Check your new email address for a confirmation link.', 'info');
      }
      const updated = await api.updateProfile(state.user.id, profileUpdates);
      state.profile = updated;
      toast('Personal info saved.', 'success');
    } catch (err) {
      toast(err.message || 'Could not save changes.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save profile';
    }
  });

  // ---- privacy ----
  qs('#privacy-form', body).addEventListener('submit', async (e) => {
    e.preventDefault();
    const comment_permission = new FormData(e.target).get('comment_permission');
    const btn = qs('button[type="submit"]', e.target);
    btn.disabled = true;
    try {
      state.profile = await api.updateProfile(state.user.id, { comment_permission });
      toast('Privacy setting saved.', 'success');
    } catch (err) {
      toast(err.message || 'Could not save that setting.', 'error');
    } finally {
      btn.disabled = false;
    }
  });

  // ---- top 5 favorites ----
  loadFavorites();
  async function loadFavorites() {
    try {
      const rows = await api.getFavorites(state.user.id);
      favorites = rows.map((r) => r.games);
      paintFavorites();
    } catch (err) {
      qs('#favorites-list', body).innerHTML = `<p class="muted">Couldn't load favourites: ${esc(err.message)}</p>`;
    }
  }

  function paintFavorites() {
    const list = qs('#favorites-list', body);
    const rows = [];
    for (let i = 0; i < 3; i++) {
      const g = favorites[i];
      rows.push(g ? `
        <div class="favorite-row" data-index="${i}">
          <span class="favorite-row__handle" data-drag-handle>${iconDrag()}</span>
          <img class="favorite-row__cover" src="${esc(igdbSized(g.cover_url, 'cover_small') || placeholderCover(g.title))}" alt="" loading="lazy" decoding="async">
          <span class="favorite-row__title">${esc(g.title)}</span>
          <button type="button" class="favorite-row__remove" data-remove-index="${i}" aria-label="Remove">${iconClose()}</button>
        </div>` : `
        <button type="button" class="favorite-row favorite-row--empty" data-add-index="${i}">
          ${iconPlus()} <span>Add a favourite</span>
        </button>`);
    }
    list.innerHTML = rows.join('');
    qs('#save-favorites', body).style.display = favorites.length ? '' : 'none';

    qsa('[data-add-index]', list).forEach((btn) => {
      btn.addEventListener('click', () => openFavoritePicker(Number(btn.dataset.addIndex)));
    });
    qsa('[data-remove-index]', list).forEach((btn) => {
      btn.addEventListener('click', () => {
        favorites.splice(Number(btn.dataset.removeIndex), 1);
        paintFavorites();
      });
    });
    wireFavoriteDrag(list);
  }

  function wireFavoriteDrag(list) {
    let draggedEl = null;

    qsa('[data-drag-handle]', list).forEach((handle) => {
      handle.addEventListener('pointerdown', (e) => {
        draggedEl = handle.closest('.favorite-row[data-index]');
        if (!draggedEl) return;
        draggedEl.classList.add('favorite-row--dragging');
        handle.setPointerCapture(e.pointerId);
      });

      handle.addEventListener('pointermove', (e) => {
        if (!draggedEl) return;
        // Re-read live DOM order every move instead of tracking a stale
        // index — insertBefore below repositions the real node (rather
        // than re-rendering), which is what keeps the pointer capture
        // (and this whole drag gesture) alive across multiple swaps.
        const rows = qsa('.favorite-row[data-index]', list);
        const under = rows.find((r) => {
          if (r === draggedEl) return false;
          const box = r.getBoundingClientRect();
          return e.clientY >= box.top && e.clientY <= box.bottom;
        });
        if (!under) return;
        const fromIndex = rows.indexOf(draggedEl);
        const toIndex = rows.indexOf(under);
        if (fromIndex === toIndex) return;
        if (fromIndex < toIndex) list.insertBefore(draggedEl, under.nextSibling);
        else list.insertBefore(draggedEl, under);
        const [moved] = favorites.splice(fromIndex, 1);
        favorites.splice(toIndex, 0, moved);
      });

      const endDrag = () => {
        if (draggedEl) draggedEl.classList.remove('favorite-row--dragging');
        draggedEl = null;
        paintFavorites();
      };
      handle.addEventListener('pointerup', endDrag);
      handle.addEventListener('pointercancel', endDrag);
    });
  }

  function openFavoritePicker(slotIndex) {
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay';
    overlay.innerHTML = `
      <div class="modal modal--tall">
        <header class="modal__header">
          <h2>Add a favourite</h2>
          <button class="modal__close" data-close>${iconClose()}</button>
        </header>
        <div class="modal__body">
          <label class="field"><span>Search for a game</span><input type="text" id="fav-search" autocomplete="off" placeholder="Start typing a title…"></label>
          <div id="fav-results"></div>
        </div>
      </div>`;
    document.body.appendChild(overlay);
    const close = () => overlay.remove();
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    qs('[data-close]', overlay).addEventListener('click', close);
    enableSwipeToDismiss(qs('.modal', overlay), close);

    const input = qs('#fav-search', overlay);
    const results = qs('#fav-results', overlay);
    const doSearch = debounce(async () => {
      const q = input.value.trim();
      if (!q) { results.innerHTML = ''; return; }
      results.innerHTML = '<div class="spinner"></div>';
      try {
        const { results: found } = await api.searchGamesEverywhere(q);
        results.innerHTML = combinedGameResults(found);
        wireCombinedGameResults(results, found, {
          onLocal: (g) => { favorites[slotIndex] = g; paintFavorites(); close(); },
          onRemote: async (g) => {
            const saved = await api.addGame(g, state.user.id);
            favorites[slotIndex] = saved;
            paintFavorites();
            close();
          },
        });
      } catch (err) {
        results.innerHTML = `<p class="muted">Couldn't search right now: ${esc(err.message)}</p>`;
      }
    }, 350);
    input.addEventListener('input', doSearch);
    input.focus();
  }

  qs('#save-favorites', body).addEventListener('click', async () => {
    const btn = qs('#save-favorites', body);
    btn.disabled = true;
    btn.textContent = 'Saving…';
    try {
      await api.setFavorites(state.user.id, favorites.map((g) => g.id));
      toast('Favourites saved.', 'success');
    } catch (err) {
      toast(err.message || 'Could not save favourites.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save favourites';
    }
  });

  // ---- password ----
  qs('#password-form', body).addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = new FormData(e.target);
    const btn = qs('button[type="submit"]', e.target);
    btn.disabled = true;
    btn.textContent = 'Changing…';
    try {
      await changePassword(form.get('current'), form.get('next'));
      toast('Password changed.', 'success');
      e.target.reset();
    } catch (err) {
      toast(err.message || 'Could not change your password.', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Change password';
    }
  });

  // ---- logout ----
  qs('#logout-btn', body).addEventListener('click', async () => {
    const btn = qs('#logout-btn', body);
    btn.disabled = true;
    btn.textContent = 'Logging out…';
    try {
      await signOut();
      // app.js's SIGNED_OUT listener takes over from here and shows the login screen
    } catch (err) {
      toast(err.message || 'Could not log out.', 'error');
      btn.disabled = false;
      btn.textContent = 'Log out';
    }
  });

  // Deletion is irreversible and cascades, so it asks twice: once for
  // intent, then for the username typed out in full. A single confirm()
  // is too easy to dismiss by reflex for something this destructive.
  qs('#delete-account-btn', body).addEventListener('click', async () => {
    const btn = qs('#delete-account-btn', body);
    const username = state.profile?.username || '';
    if (!confirm('Delete your account permanently? Your diary, reviews, ratings and lists will all be removed.')) return;
    const typed = prompt(`This cannot be undone.\n\nType your username (${username}) to confirm:`);
    if (typed === null) return;
    if (typed.trim().toLowerCase() !== username.toLowerCase()) {
      toast("That didn't match your username — nothing was deleted.", 'error');
      return;
    }
    btn.disabled = true;
    btn.textContent = 'Deleting…';
    try {
      await api.deleteAccount();
      // deleteAccount() signs out on success; app.js's SIGNED_OUT
      // listener then swaps in the auth screen.
    } catch (err) {
      toast(err.message || 'Could not delete your account.', 'error');
      btn.disabled = false;
      btn.textContent = 'Delete my account';
    }
  });
}
