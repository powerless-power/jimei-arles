		(function () {
			var tabBtns = document.querySelectorAll('.tab-btn');
			var venueBtns = document.querySelectorAll('.venue-btn');
			var tabPanels = {
				guide: document.getElementById('tab-guide'),
				'opening-week': document.getElementById('tab-talks'),
				notes: document.getElementById('tab-notes')
			};
			var venuePanels = {
				jimei: document.getElementById('venue-jimei'),
				threeshadows: document.getElementById('venue-threeshadows'),
				archipelago: document.getElementById('venue-archipelago'),
				parallel: document.getElementById('venue-parallel')
			};
			var floorBtns = document.querySelectorAll('#venue-jimei .floor-nav [data-floor]');
			var floorGroups = {};
			floorBtns.forEach(function (b) {
				var id = b.getAttribute('data-floor');
				floorGroups[id] = document.getElementById(id);
			});

			var DEFAULT_TAB = 'guide';
			var DEFAULT_VENUE = 'jimei';
			var DEFAULT_FLOOR = 'jimei-f1';
			var tabNames = Object.keys(tabPanels);
			var venueNames = Object.keys(venuePanels);
			var floorNames = Object.keys(floorGroups);
			var lastVenue = DEFAULT_VENUE;
			var lastFloor = DEFAULT_FLOOR;
			var current = { tab: DEFAULT_TAB, venue: DEFAULT_VENUE, floor: DEFAULT_FLOOR };

			function normalize(tab, venue, floor) {
				var fallback = floorNames.indexOf(lastFloor) >= 0 ? lastFloor : DEFAULT_FLOOR;
				return {
					tab: tabNames.indexOf(tab) >= 0 ? tab : DEFAULT_TAB,
					venue: venueNames.indexOf(venue) >= 0 ? venue : DEFAULT_VENUE,
					floor: floorNames.indexOf(floor) >= 0 ? floor : fallback
				};
			}

			function stateFromHash() {
				var hash = (location.hash || '').replace(/^#/, '');
				if (!hash) return null;
				if (floorNames.indexOf(hash) >= 0) return { tab: 'guide', venue: 'jimei', floor: hash };
				if (/^(d20|d21|d22|howto)$/.test(hash)) return { tab: 'opening-week', venue: null };
				return null;
			}

			function readState() {
				var params = new URLSearchParams(location.search);
				var venueParam = params.get('venue');
				if (venueNames.indexOf(venueParam) >= 0) lastVenue = venueParam;
				var tab = params.get('tab');
				var venue = venueParam;
				var fromHash = stateFromHash();
				if (fromHash) {
					tab = fromHash.tab;
					if (fromHash.venue) venue = fromHash.venue;
					if (fromHash.floor) lastFloor = fromHash.floor;
				}
				var state = normalize(tab, venue, fromHash && fromHash.floor);
				if (!(fromHash && fromHash.floor)) state.floor = DEFAULT_FLOOR;
				state.venue = state.tab === DEFAULT_TAB ? (venueNames.indexOf(venue) >= 0 ? venue : lastVenue) : DEFAULT_VENUE;
				return state;
			}

			function writeUrl(state, replace, syncHash) {
				try {
					var url = new URL(location.href);
					url.searchParams.set('tab', state.tab);
					if (state.tab === DEFAULT_TAB) url.searchParams.set('venue', state.venue);
					else url.searchParams.delete('venue');
					if (syncHash) {
						url.hash = state.tab === DEFAULT_TAB && state.venue === DEFAULT_VENUE && floorNames.indexOf(state.floor) >= 0
							? state.floor : '';
					}
					if (replace) history.replaceState(null, '', url.href);
					else history.pushState(null, '', url.href);
				} catch (e) {
					// 部分本地 file:// 环境不允许 history API，此时仅切换界面
				}
			}

			function applyState(next, scroll) {
				current = next;
				if (next.tab === DEFAULT_TAB) lastVenue = next.venue;
				if (floorNames.indexOf(next.floor) >= 0) lastFloor = next.floor;

				tabBtns.forEach(function (b) {
					b.classList.toggle('active', b.getAttribute('data-tab') === next.tab);
				});
				Object.keys(tabPanels).forEach(function (key) {
					tabPanels[key].classList.toggle('active', key === next.tab);
				});
				venueBtns.forEach(function (b) {
					b.classList.toggle('active', b.getAttribute('data-venue') === next.venue);
				});
				Object.keys(venuePanels).forEach(function (key) {
					venuePanels[key].classList.toggle('active', key === next.venue);
				});
				floorBtns.forEach(function (b) {
					var on = b.getAttribute('data-floor') === next.floor;
					b.classList.toggle('active', on);
					b.setAttribute('aria-selected', on ? 'true' : 'false');
				});
				floorNames.forEach(function (id) {
					floorGroups[id].classList.toggle('active', id === next.floor);
					floorGroups[id].setAttribute('role', 'tabpanel');
				});

				if (next.tab === 'notes') {
					setTimeout(function () {
						window.dispatchEvent(new CustomEvent('notes-tab-shown'));
					}, 0);
				}
				if (scroll) window.scrollTo({ top: 0, behavior: 'smooth' });
			}

			tabBtns.forEach(function (btn) {
				btn.addEventListener('click', function () {
					var tab = btn.getAttribute('data-tab');
					var next = normalize(tab, tab === DEFAULT_TAB ? lastVenue : DEFAULT_VENUE);
					writeUrl(next, false, true);
					applyState(next, true);
				});
			});

			venueBtns.forEach(function (btn) {
				btn.addEventListener('click', function () {
					var next = normalize(DEFAULT_TAB, btn.getAttribute('data-venue'));
					writeUrl(next, false, true);
					applyState(next, true);
				});
			});

			floorBtns.forEach(function (btn) {
				btn.addEventListener('click', function (e) {
					e.preventDefault();
					var next = normalize(DEFAULT_TAB, DEFAULT_VENUE, btn.getAttribute('data-floor'));
					writeUrl(next, false, true);
					applyState(next, false);
					var target = floorGroups[next.floor];
					if (target) target.scrollIntoView();
				});
			});

			function scrollToHash() {
				var target = document.getElementById((location.hash || '').slice(1));
				if (target) target.scrollIntoView();
				return !!target;
			}

			window.addEventListener('popstate', function () {
				var next = readState();
				applyState(next, false);
				if (!scrollToHash()) window.scrollTo({ top: 0, behavior: 'smooth' });
			});

			window.addEventListener('hashchange', function () {
				var fromHash = stateFromHash();
				if (!fromHash) return;
				if (fromHash.floor) lastFloor = fromHash.floor;
				var next = normalize(fromHash.tab, fromHash.venue || lastVenue, fromHash.floor);
				if (next.tab === current.tab && next.venue === current.venue && next.floor === current.floor) {
					scrollToHash();
					return;
				}
				writeUrl(next, true, false);
				applyState(next, false);
				scrollToHash();
			});

			var initial = readState();
			applyState(initial, false);
			writeUrl(initial, true, false);
			if (stateFromHash()) {
				setTimeout(scrollToHash, 0);
			}
		})();

		(function () {
			'use strict';

			var DB_NAME = 'jimei-arles-notes';
			var DB_VERSION = 1;
			var MAX_EDGE = 1280;
			var JPEG_QUALITY = 0.8;
			var PDFMAKE_CDN = 'https://cdn.jsdelivr.net/npm/pdfmake@0.3.14/build/pdfmake.min.js';
			var PDF_FONT_REGULAR = 'https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Regular.otf';
			var PDF_FONT_BOLD = 'https://cdn.jsdelivr.net/gh/notofonts/noto-cjk@main/Sans/OTF/SimplifiedChinese/NotoSansCJKsc-Bold.otf';

			var state = {
				db: null,
				available: false,
				items: [],
				byKey: {},
				current: null,
				note: null,
				dirty: false,
				photoUrls: {},
				saveTimer: null,
				toastTimer: null,
				confirmTimer: null,
				pdfLoading: null,
				fontRegistered: false,
				notesRenderId: 0,
				notesUrls: [],
				photoDrag: null,
				sortingPhotos: false,
				lightboxPhotoId: null,
				lightboxConfirmTimer: null
			};

			var el = {};

			el.overlay = $('note-overlay');
			el.panel = $('note-panel');
			el.panelTitle = $('note-panel-title');
			el.panelMeta = $('note-panel-meta');
			el.closeBtn = $('note-close');
			el.text = $('note-text');
			el.photos = $('note-photos');
			el.count = $('note-photo-count');
			el.file = $('note-file');
			el.status = $('note-status');
			el.deleteBtn = $('note-delete');
			el.toast = $('note-toast');
			el.progress = $('export-progress');
			el.progressText = $('export-progress-text');
			el.exportBtn = $('export-notes-btn');
			el.exportMenu = $('export-menu');
			el.lightbox = $('note-lightbox');
			el.lightboxImg = $('note-lightbox-img');
			el.lightboxActions = $('note-lightbox-actions');
			el.lightboxDel = $('note-lightbox-del');
			el.sortBtn = $('note-sort-btn');
			el.sortDoneBtn = $('note-sort-done');
			el.notesTab = $('tab-notes');
			el.notesList = $('notes-list');
			el.notesEmpty = $('notes-empty');
			el.notesCount = $('notes-count');

			function $(id) {
				return document.getElementById(id);
			}

			function pad(n) {
				return n < 10 ? '0' + n : '' + n;
			}

			function formatTime(ts) {
				var d = new Date(ts);
				return pad(d.getHours()) + ':' + pad(d.getMinutes());
			}

			function formatDate(ts) {
				var d = new Date(ts);
				return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + formatTime(ts);
			}

			function cleanText(s) {
				return (s || '').replace(/\s+/g, ' ').trim();
			}

			function firstText(node) {
				if (!node) return '';
				var first = node.firstChild;
				return cleanText(first && first.nodeType === 3 ? first.nodeValue : node.textContent);
			}

			function toast(msg) {
				el.toast.textContent = msg;
				el.toast.classList.add('show');
				clearTimeout(state.toastTimer);
				state.toastTimer = setTimeout(function () {
					el.toast.classList.remove('show');
				}, 2600);
			}

			function setStatus(text, isError) {
				el.status.textContent = text;
				el.status.classList.toggle('error', !!isError);
			}

			/* ---------- IndexedDB ---------- */

			var DB = {
				open: function () {
					return new Promise(function (resolve, reject) {
						if (!window.indexedDB) {
							reject(new Error('IndexedDB unavailable'));
							return;
						}
						var req = indexedDB.open(DB_NAME, DB_VERSION);
						req.onupgradeneeded = function (e) {
							var db = e.target.result;
							if (!db.objectStoreNames.contains('notes')) {
								db.createObjectStore('notes', { keyPath: 'key' });
							}
							if (!db.objectStoreNames.contains('photos')) {
								db.createObjectStore('photos', { keyPath: 'id' });
							}
						};
						req.onsuccess = function (e) { resolve(e.target.result); };
						req.onerror = function () { reject(req.error || new Error('open failed')); };
						req.onblocked = function () { reject(new Error('IndexedDB blocked')); };
					});
				},
				run: function (storeName, mode, fn) {
					return Promise.resolve(state.db).then(function (db) {
						return new Promise(function (resolve, reject) {
							var tx = db.transaction(storeName, mode);
							var store = tx.objectStore(storeName);
							var out;
							var req = fn(store);
							if (req) {
								req.onsuccess = function () { out = req.result; };
							}
							tx.oncomplete = function () { resolve(out); };
							tx.onerror = function () { reject(tx.error || new Error('transaction failed')); };
							tx.onabort = function () { reject(tx.error || new Error('transaction aborted')); };
						});
					});
				},
				getAllNotes: function () {
					return this.run('notes', 'readonly', function (s) { return s.getAll(); });
				},
				getNote: function (key) {
					return this.run('notes', 'readonly', function (s) { return s.get(key); });
				},
				putNote: function (note) {
					return this.run('notes', 'readwrite', function (s) { return s.put(note); });
				},
				delNote: function (key) {
					return this.run('notes', 'readwrite', function (s) { return s.delete(key); });
				},
				getPhoto: function (id) {
					return this.run('photos', 'readonly', function (s) { return s.get(id); });
				},
				putPhoto: function (photo) {
					return this.run('photos', 'readwrite', function (s) { return s.put(photo); });
				},
				delPhoto: function (id) {
					return this.run('photos', 'readwrite', function (s) { return s.delete(id); });
				}
			};

			/* ---------- 项目识别 ---------- */

			function injectButton(item) {
				var btn = document.createElement('button');
				btn.type = 'button';
				btn.className = 'note-btn';
				btn.setAttribute('aria-label', '为「' + item.title + '」写笔记');
				btn.innerHTML = '<span class="note-btn-label">写笔记</span><span class="note-dot" aria-hidden="true"></span>';
				btn.addEventListener('click', function (e) {
					e.stopPropagation();
					openPanel(item);
				});
				item.el.appendChild(btn);
				item.btn = btn;
			}

			function registerItems() {
				var used = {};
				var nodes = document.querySelectorAll('.ex-card, .talk-item');
				Array.prototype.forEach.call(nodes, function (node) {
					var isEx = node.classList.contains('ex-card');
					var titleNode = node.querySelector(isEx ? 'h3' : 'h4');
					var title = cleanText(titleNode ? titleNode.textContent : '');
					if (!title) {
						console.error('[NotesApp] 笔记宿主缺少标题，已跳过', node);
						return;
					}

					var key = cleanText(node.getAttribute('data-note-id') || '');
					if (!key) {
						console.error('[NotesApp] 笔记宿主缺少 data-note-id，已跳过', node);
						return;
					}
					if (used[key]) {
						console.error('[NotesApp] 重复的 data-note-id，已跳过：' + key, node);
						return;
					}
					used[key] = true;

					var meta = '';
					var section = '';
					if (isEx) {
						var venuePanel = node.closest('.venue-panel');
						var venue = venuePanel && venuePanel.querySelector('.venue-head h2')
							? cleanText(venuePanel.querySelector('.venue-head h2').textContent) : '';
						var tag = node.querySelector('.ex-tag');
						var floor = node.closest('.floor-group');
						var badge = floor && floor.querySelector('.badge')
							? cleanText(floor.querySelector('.badge').textContent) : '';
						meta = [venue, cleanText(tag ? tag.textContent : ''), badge].filter(Boolean).join(' · ');
						section = venue || '展览';
					} else {
						var block = node.closest('.day-block');
						var day = block && block.querySelector('.day-head .day')
							? cleanText(block.querySelector('.day-head .day').textContent) : '';
						var date = block && block.querySelector('.day-head .date')
							? cleanText(block.querySelector('.day-head .date').textContent) : '';
						meta = [day, date, firstText(node.querySelector('.talk-time'))].filter(Boolean).join(' · ');
						section = '开幕周活动';
					}

					var item = {
						el: node,
						key: key,
						title: title,
						meta: meta,
						section: section,
						isEx: isEx,
						btn: null
					};
					node.setAttribute('data-note-key', key);
					node.classList.add('note-host');
					injectButton(item);
					state.items.push(item);
					state.byKey[key] = item;
				});
			}

			function hasContent(note) {
				return !!(note && ((note.text && note.text.trim()) || (note.photoIds && note.photoIds.length)));
			}

			function applyNoteIndex(notes) {
				var map = {};
				notes.forEach(function (n) { map[n.key] = n; });
				state.items.forEach(function (item) {
					var has = hasContent(map[item.key]);
					item.btn.classList.toggle('has-note', has);
					item.btn.querySelector('.note-btn-label').textContent = has ? '查看笔记' : '写笔记';
				});
			}

			function updateMark(key) {
				var item = state.byKey[key];
				if (!item || !item.btn) return;
				DB.getNote(key).then(function (note) {
					var has = hasContent(note);
					item.btn.classList.toggle('has-note', has);
					item.btn.querySelector('.note-btn-label').textContent = has ? '查看笔记' : '写笔记';
				}).catch(function () {});
			}

			/* ---------- 笔记预览 ---------- */

			function revokeNotesUrls() {
				state.notesUrls.forEach(function (url) { URL.revokeObjectURL(url); });
				state.notesUrls = [];
			}

			function buildNoteCard(item, note, renderId) {
				var card = document.createElement('article');
				card.className = 'note-card';

				var meta = document.createElement('div');
				meta.className = 'note-card-meta';
				meta.textContent = note.meta || item.meta;
				card.appendChild(meta);

				var title = document.createElement('h3');
				title.className = 'note-card-title';
				title.textContent = note.title || item.title;
				card.appendChild(title);

				if (note.text && note.text.trim()) {
					var text = document.createElement('p');
					text.className = 'note-card-text';
					text.textContent = note.text;
					card.appendChild(text);
				}

				var ids = (note.photoIds || []).slice(0, 4);
				if (ids.length) {
					var strip = document.createElement('div');
					strip.className = 'note-card-photos';
					card.appendChild(strip);
					var photos = [];
					var chain = Promise.resolve();
					ids.forEach(function (id) {
						chain = chain.then(function () {
							return DB.getPhoto(id).then(function (photo) {
								photos.push(photo);
							});
						});
					});
					chain.then(function () {
						if (renderId !== state.notesRenderId) return;
						photos.forEach(function (photo) {
							if (!photo || !photo.blob) return;
							var url = URL.createObjectURL(photo.blob);
							state.notesUrls.push(url);
							var img = document.createElement('img');
							img.src = url;
							img.alt = photo.name || '笔记照片';
							strip.appendChild(img);
						});
					}).catch(function () {});
				}

				var foot = document.createElement('div');
				foot.className = 'note-card-foot';
				var time = document.createElement('span');
				time.className = 'note-card-time';
				time.textContent = note.updatedAt ? ('更新于 ' + formatDate(note.updatedAt)) : '';
				foot.appendChild(time);
				var edit = document.createElement('button');
				edit.type = 'button';
				edit.className = 'note-card-edit';
				edit.textContent = '查看 / 编辑';
				foot.appendChild(edit);
				card.appendChild(foot);

				card.addEventListener('click', function () { openPanel(item); });
				return card;
			}

			function renderNotesTab() {
				if (!el.notesList) return;
				var renderId = ++state.notesRenderId;
				DB.getAllNotes().then(function (notes) {
					if (renderId !== state.notesRenderId) return;
					var map = {};
					(notes || []).forEach(function (n) { map[n.key] = n; });

					var entries = [];
					state.items.forEach(function (item) {
						var note = map[item.key];
						if (hasContent(note)) entries.push({ item: item, note: note });
					});
					Object.keys(map).forEach(function (key) {
						if (state.byKey[key] || !hasContent(map[key])) return;
						entries.push({
							item: {
								key: key,
								title: map[key].title || '未命名条目',
								meta: map[key].meta || '',
								section: '其他'
							},
							note: map[key]
						});
					});

					el.notesCount.textContent = entries.length;
					el.notesEmpty.hidden = entries.length > 0;
					revokeNotesUrls();
					el.notesList.innerHTML = '';
					entries.forEach(function (entry) {
						el.notesList.appendChild(buildNoteCard(entry.item, entry.note, renderId));
					});
				}).catch(function (err) {
					if (state.available) console.error('[NotesApp] load notes preview failed', err);
					el.notesCount.textContent = '0';
					el.notesEmpty.hidden = false;
					el.notesList.innerHTML = '';
				});
			}

			function refreshNotesTab() {
				if (el.notesTab && el.notesTab.classList.contains('active')) renderNotesTab();
			}

			window.addEventListener('notes-tab-shown', renderNotesTab);

			/* ---------- 编辑面板 ---------- */

			function newNote(item) {
				return {
					key: item.key,
					title: item.title,
					meta: item.meta,
					text: '',
					photoIds: [],
					updatedAt: 0
				};
			}

			function updateSortButtons() {
				var sorting = state.sortingPhotos;
				el.sortBtn.hidden = sorting;
				el.sortDoneBtn.hidden = !sorting;
				el.photos.classList.toggle('sorting', sorting);
			}

			function closeLightbox() {
				el.lightbox.classList.remove('show');
				state.lightboxPhotoId = null;
				clearTimeout(state.lightboxConfirmTimer);
				el.lightboxDel.classList.remove('confirming');
				el.lightboxDel.textContent = '删除照片';
			}

			function openPanel(item) {
				if (!state.available) {
					toast('浏览器存储不可用，笔记功能无法启用');
					return;
				}
				closePanel(true);
				state.current = item;
				el.panelTitle.textContent = item.title;
				el.panelMeta.textContent = item.meta;
				el.text.value = '';
				el.status.textContent = '';
				el.status.classList.remove('error');
				el.deleteBtn.classList.remove('confirming');
				el.deleteBtn.textContent = '删除笔记';
				state.sortingPhotos = false;
				state.photoDrag = null;
				updateSortButtons();
				el.overlay.classList.add('open');
				el.panel.classList.add('open');
				document.body.style.overflow = 'hidden';

				DB.getNote(item.key).then(function (note) {
					if (!state.current || state.current.key !== item.key) return;
					state.note = (note && typeof note === 'object') ? note : newNote(item);
					state.note.photoIds = state.note.photoIds || [];
					el.text.value = state.note.text || '';
					state.dirty = false;
					setStatus(state.note.updatedAt ? '已保存 ' + formatTime(state.note.updatedAt) : '准备就绪');
					return renderPhotos();
				}).catch(function (err) {
					setStatus('读取失败，请刷新重试', true);
					console.error('[NotesApp] read note failed', err);
				});
			}

			function closePanel(force) {
				clearTimeout(state.saveTimer);
				if (!force && state.current && state.note && state.dirty) {
					saveCurrentNote();
				}
				state.current = null;
				state.note = null;
				state.dirty = false;
				state.photoDrag = null;
				state.sortingPhotos = false;
				updateSortButtons();
				closeLightbox();
				el.overlay.classList.remove('open');
				el.panel.classList.remove('open');
				document.body.style.overflow = '';
				el.photos.innerHTML = '';
				revokePhotoUrls();
			}

			function saveCurrentNote() {
				if (!state.current || !state.note) return Promise.resolve(null);
				var item = state.current;
				var note = state.note;
				note.title = item.title;
				note.meta = item.meta;
				note.updatedAt = Date.now();
				setStatus('保存中…');
				return DB.putNote(note).then(function () {
					state.dirty = false;
					setStatus('已保存 ' + formatTime(note.updatedAt));
					updateMark(item.key);
					refreshNotesTab();
					return note;
				}).catch(function (err) {
					setStatus('保存失败，点击重试', true);
					if (err && (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
						toast('浏览器存储空间不足，请删除部分照片');
					}
					console.error('[NotesApp] save note failed', err);
					throw err;
				});
			}

			el.text.addEventListener('input', function () {
				if (!state.note) return;
				state.note.text = el.text.value;
				state.dirty = true;
				setStatus('编辑中…');
				clearTimeout(state.saveTimer);
				state.saveTimer = setTimeout(function () {
					saveCurrentNote().catch(function () {});
				}, 500);
			});

			el.status.addEventListener('click', function () {
				if (el.status.classList.contains('error') && state.note) {
					saveCurrentNote().catch(function () {});
				}
			});

			el.closeBtn.addEventListener('click', function () { closePanel(); });
			el.overlay.addEventListener('click', function () { closePanel(); });
			document.addEventListener('keydown', function (e) {
				if (e.keyCode !== 27 && e.key !== 'Escape') return;
				if (el.lightbox.classList.contains('show')) {
					closeLightbox();
				} else if (el.exportMenu && el.exportMenu.classList.contains('open')) {
					closeExportMenu();
				} else if (state.sortingPhotos) {
					exitSortMode();
				} else if (el.panel.classList.contains('open')) {
					closePanel();
				}
			});

			el.deleteBtn.addEventListener('click', function () {
				if (!state.note || !state.current) return;
				if (!el.deleteBtn.classList.contains('confirming')) {
					el.deleteBtn.classList.add('confirming');
					el.deleteBtn.textContent = '确认删除？';
					clearTimeout(state.confirmTimer);
					state.confirmTimer = setTimeout(function () {
						el.deleteBtn.classList.remove('confirming');
						el.deleteBtn.textContent = '删除笔记';
					}, 4000);
					return;
				}
				clearTimeout(state.confirmTimer);
				var key = state.current.key;
				var ids = (state.note.photoIds || []).slice();
				var chain = Promise.resolve();
				ids.forEach(function (id) {
					chain = chain.then(function () { return DB.delPhoto(id); });
				});
				chain.then(function () { return DB.delNote(key); })
					.then(function () {
						clearTimeout(state.saveTimer);
						closePanel(true);
						updateMark(key);
						refreshNotesTab();
						toast('笔记已删除');
					})
					.catch(function (err) {
						toast('删除失败，请重试');
						console.error('[NotesApp] delete failed', err);
					});
			});

			/* ---------- 照片 ---------- */

			function compressImage(file) {
				return new Promise(function (resolve, reject) {
					var reader = new FileReader();
					reader.onerror = function () { reject(reader.error || new Error('read failed')); };
					reader.onload = function () {
						var img = new Image();
						img.onerror = function () { reject(new Error('图片解码失败')); };
						img.onload = function () {
							var w = img.naturalWidth || img.width;
							var h = img.naturalHeight || img.height;
							var scale = Math.min(1, MAX_EDGE / Math.max(w, h));
							var tw = Math.max(1, Math.round(w * scale));
							var th = Math.max(1, Math.round(h * scale));
							var canvas = document.createElement('canvas');
							canvas.width = tw;
							canvas.height = th;
							var ctx = canvas.getContext('2d');
							ctx.fillStyle = '#ffffff';
							ctx.fillRect(0, 0, tw, th);
							ctx.drawImage(img, 0, 0, tw, th);
							canvas.toBlob(function (blob) {
								if (blob) resolve(blob); else reject(new Error('图片压缩失败'));
							}, 'image/jpeg', JPEG_QUALITY);
						};
						img.src = reader.result;
					};
					reader.readAsDataURL(file);
				});
			}

			function revokePhotoUrls() {
				Object.keys(state.photoUrls).forEach(function (id) {
					URL.revokeObjectURL(state.photoUrls[id]);
					delete state.photoUrls[id];
				});
			}

			function renderPhotos() {
				if (!state.current) return Promise.resolve();
				revokePhotoUrls();
				el.photos.innerHTML = '';
				var key = state.current.key;
				var ids = (state.note && state.note.photoIds) || [];
				el.count.textContent = ids.length + ' 张';
				var sorting = state.sortingPhotos;
				updateSortButtons();
				var chain = Promise.resolve();
				ids.forEach(function (id) {
					chain = chain.then(function () {
						return DB.getPhoto(id).then(function (photo) {
							if (!photo || !photo.blob) return;
							if (!state.current || state.current.key !== key) return;
							var url = URL.createObjectURL(photo.blob);
							state.photoUrls[id] = url;
							var wrap = document.createElement('div');
							wrap.className = 'note-photo';
							wrap.setAttribute('data-photo-id', id);
							if (sorting) wrap.draggable = true;
							var img = document.createElement('img');
							img.draggable = sorting;
							img.src = url;
							img.alt = photo.name || '笔记照片';
							img.onerror = function () { wrap.style.opacity = '.35'; };
							if (!sorting) {
								img.addEventListener('click', function () {
									state.lightboxPhotoId = id;
									el.lightboxImg.src = url;
									el.lightbox.classList.add('show');
								});
							}
							wrap.appendChild(img);
							el.photos.appendChild(wrap);
						}).catch(function () {});
					});
				});
				return chain;
			}

			function findPhotoWrap(node) {
				while (node && node !== el.photos) {
					if (node.classList && node.classList.contains('note-photo')) return node;
					node = node.parentNode;
				}
				return null;
			}

			function clearDragStyles() {
				Array.prototype.forEach.call(el.photos.querySelectorAll('.note-photo'), function (node) {
					node.classList.remove('dragging');
				});
			}

			function onPhotoDragStart(e) {
				if (!state.sortingPhotos) { e.preventDefault(); return; }
				var wrap = findPhotoWrap(e.target);
				if (!wrap) { e.preventDefault(); return; }
				state.photoDrag = { id: wrap.getAttribute('data-photo-id'), wrap: wrap };
				if (e.dataTransfer) {
					e.dataTransfer.effectAllowed = 'move';
					e.dataTransfer.setData('text/plain', state.photoDrag.id);
				}
				setTimeout(function () {
					if (state.photoDrag && state.photoDrag.wrap === wrap) wrap.classList.add('dragging');
				}, 0);
			}

			function onPhotosDragOver(e) {
				if (!state.sortingPhotos || !state.photoDrag) return;
				e.preventDefault();
				if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
				var wrap = findPhotoWrap(e.target);
				var dragged = state.photoDrag.wrap;
				if (!wrap || wrap === dragged) return;
				var rect = wrap.getBoundingClientRect();
				var before = e.clientX < rect.left + rect.width / 2;
				el.photos.insertBefore(dragged, before ? wrap : wrap.nextSibling);
			}

			function savePhotoOrder() {
				var note = state.note;
				if (!note || !note.photoIds) return;
				var order = [];
				Array.prototype.forEach.call(el.photos.querySelectorAll('.note-photo[data-photo-id]'), function (node) {
					order.push(node.getAttribute('data-photo-id'));
				});
				if (order.length !== note.photoIds.length) return;
				var changed = false;
				for (var i = 0; i < order.length; i++) {
					if (order[i] !== note.photoIds[i]) { changed = true; break; }
				}
				if (!changed) return;
				note.photoIds = order;
				state.dirty = true;
				saveCurrentNote().then(function () {
					toast('照片顺序已保存');
				}).catch(function (err) {
					setStatus('排序保存失败，点击重试', true);
					toast('排序保存失败，请重试');
					console.error('[NotesApp] reorder photos failed', err);
				});
			}

			function onPhotosDrop(e) {
				if (!state.sortingPhotos || !state.photoDrag) return;
				e.preventDefault();
				clearDragStyles();
				state.photoDrag = null;
				savePhotoOrder();
			}

			function onPhotoDragEnd() {
				var cancelled = !!state.photoDrag;
				clearDragStyles();
				state.photoDrag = null;
				if (cancelled) renderPhotos();
				else savePhotoOrder();
			}

			function enterSortMode() {
				if (!state.note || !state.current) return;
				closeLightbox();
				state.sortingPhotos = true;
				state.photoDrag = null;
				updateSortButtons();
				renderPhotos().then(function () {
					toast('拖动照片调整顺序，完成后点「完成」');
				});
			}

			function exitSortMode() {
				state.sortingPhotos = false;
				state.photoDrag = null;
				updateSortButtons();
				renderPhotos();
			}

			el.sortBtn.addEventListener('click', function () {
				if (!state.note || (state.note.photoIds || []).length < 2) {
					toast('至少两张照片才能排序');
					return;
				}
				enterSortMode();
			});
			el.sortDoneBtn.addEventListener('click', exitSortMode);

			el.lightboxActions.addEventListener('click', function (e) { e.stopPropagation(); });
			el.lightboxDel.addEventListener('click', function () {
				var id = state.lightboxPhotoId;
				if (!id || !state.note || !state.current) return;
				if (!el.lightboxDel.classList.contains('confirming')) {
					el.lightboxDel.classList.add('confirming');
					el.lightboxDel.textContent = '确认删除？';
					clearTimeout(state.lightboxConfirmTimer);
					state.lightboxConfirmTimer = setTimeout(function () {
						el.lightboxDel.classList.remove('confirming');
						el.lightboxDel.textContent = '删除照片';
					}, 4000);
					return;
				}
				clearTimeout(state.lightboxConfirmTimer);
				el.lightboxDel.classList.remove('confirming');
				el.lightboxDel.textContent = '删除照片';
				DB.delPhoto(id).then(function () {
					var idx = state.note.photoIds.indexOf(id);
					if (idx >= 0) state.note.photoIds.splice(idx, 1);
					state.dirty = true;
					closeLightbox();
					renderPhotos();
					return saveCurrentNote();
				}).then(function () {
					toast('照片已删除');
				}).catch(function (err) {
					toast('删除失败，请重试');
					console.error('[NotesApp] delete photo failed', err);
				});
			});

			el.photos.addEventListener('dragstart', onPhotoDragStart);
			el.photos.addEventListener('dragover', onPhotosDragOver);
			el.photos.addEventListener('drop', onPhotosDrop);
			el.photos.addEventListener('dragend', onPhotoDragEnd);

			el.lightbox.addEventListener('click', closeLightbox);

			el.file.addEventListener('change', function () {
				var files = Array.prototype.slice.call(el.file.files || []);
				el.file.value = '';
				files = files.filter(function (f) { return /^image\//.test(f.type); });
				if (!files.length) return;
				if (!state.note || !state.current) {
					toast('请先打开一条笔记');
					return;
				}
				setStatus('正在处理照片…');
				var chain = Promise.resolve();
				files.forEach(function (file) {
					chain = chain.then(function () {
						return compressImage(file).then(function (blob) {
							var photo = {
								id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
								noteKey: state.current.key,
								blob: blob,
								name: file.name || 'photo.jpg',
								createdAt: Date.now()
							};
							return DB.putPhoto(photo).then(function () {
								state.note.photoIds.push(photo.id);
								state.dirty = true;
							});
						});
					});
				});
				chain.then(function () { return saveCurrentNote(); })
					.then(function () { return renderPhotos(); })
					.then(function () { toast('照片已保存到本地'); })
					.catch(function (err) {
						setStatus('照片保存失败，请重试', true);
						toast('照片保存失败，请重试');
						console.error('[NotesApp] photo save failed', err);
					});
			});

			/* ---------- PDF 导出 ---------- */

			function loadScript(src) {
				return new Promise(function (resolve, reject) {
					var s = document.createElement('script');
					s.src = src;
					s.async = true;
					s.onload = function () { resolve(); };
					s.onerror = function () { reject(new Error('CDN 加载失败')); };
					document.head.appendChild(s);
				});
			}

			function readBlobAsBytes(blob) {
				return new Promise(function (resolve, reject) {
					var reader = new FileReader();
					reader.onerror = function () { reject(new Error('文件读取失败')); };
					reader.onload = function () { resolve(new Uint8Array(reader.result)); };
					reader.readAsArrayBuffer(blob);
				});
			}

			function bytesToBase64(bytes) {
				var chunk = 0x2000;
				var parts = [];
				for (var i = 0; i < bytes.length; i += chunk) {
					parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunk)));
				}
				return btoa(parts.join(''));
			}

			function dataUrlFromImage(img) {
				return 'data:' + (img.type || 'image/jpeg') + ';base64,' + bytesToBase64(img.bytes);
			}

			function collectExportData(notes) {
				var map = {};
				notes.forEach(function (n) { map[n.key] = n; });

				var photoIds = [];
				notes.forEach(function (note) {
					(note.photoIds || []).forEach(function (id) {
						if (photoIds.indexOf(id) < 0) photoIds.push(id);
					});
				});

				var photos = {};
				var photoTasks = photoIds.map(function (id) {
					return DB.getPhoto(id).then(function (photo) {
						if (!photo || !photo.blob) return;
						return readBlobAsBytes(photo.blob).then(function (bytes) {
							photos[id] = { bytes: bytes, type: photo.blob.type || 'image/jpeg' };
						});
					}).catch(function () {});
				});

				return Promise.all(photoTasks).then(function () {
					var entries = [];
					state.items.forEach(function (item) {
						var note = map[item.key];
						if (!hasContent(note)) return;
						var images = [];
						(note.photoIds || []).forEach(function (id) {
							if (photos[id]) images.push({ id: id, bytes: photos[id].bytes, type: photos[id].type });
						});
						entries.push({
							key: item.key,
							title: note.title || item.title,
							meta: note.meta || item.meta,
							section: item.section,
							text: note.text || '',
							updatedAt: note.updatedAt || 0,
							images: images
						});
					});
					return entries;
				});
			}

			function loadPdfLib() {
				if (state.pdfLoading) return state.pdfLoading;
				state.pdfLoading = (window.pdfMake ? Promise.resolve() : loadScript(PDFMAKE_CDN))
					.then(function () {
						if (!window.pdfMake) throw new Error('CDN 加载失败');
						if (!state.fontRegistered) {
							pdfMake.addFonts({
								NotoSansSC: {
									normal: PDF_FONT_REGULAR,
									bold: PDF_FONT_BOLD,
									italics: PDF_FONT_REGULAR,
									bolditalics: PDF_FONT_BOLD
								}
							});
							state.fontRegistered = true;
						}
					}).catch(function (err) {
						state.pdfLoading = null;
						throw err;
					});
				return state.pdfLoading;
			}

			function buildDocDefinition(entries) {
				var content = [
					{ text: '我的观展笔记', fontSize: 24, bold: true, margin: [0, 0, 0, 6] },
					{ text: '2026 集美·阿尔勒影像艺术季 · 导出于 ' + formatDate(Date.now()), fontSize: 10, color: '#6e6e73', margin: [0, 0, 0, 12] },
					{ canvas: [{ type: 'rect', x: 0, y: 0, w: 40, h: 2, color: '#b54a3a' }], margin: [0, 0, 0, 18] }
				];

				var lastSection = '';
				entries.forEach(function (entry) {
					if (entry.section !== lastSection) {
						content.push({
							text: entry.section,
							fontSize: 14,
							bold: true,
							color: '#b54a3a',
							margin: [0, 14, 0, 8]
						});
						lastSection = entry.section;
					}

					var stack = [
						{ text: entry.meta, fontSize: 9, color: '#a1a1a6', margin: [0, 0, 0, 3] },
						{ text: entry.title, fontSize: 14, bold: true, margin: [0, 0, 0, 6] }
					];

					if (entry.text && entry.text.trim()) {
						stack.push({ text: entry.text, fontSize: 10.5, color: '#3a3a3c', lineHeight: 1.6 });
					}

					var images = [];
					entry.images.forEach(function (img) {
						images.push({ image: dataUrlFromImage(img), width: 120, margin: [0, 8, 8, 0] });
					});
					if (images.length) {
						stack.push({ columns: images, columnGap: 8 });
					}

					content.push({
						stack: stack,
						margin: [0, 0, 0, 16],
						pageBreak: 'avoid'
					});
				});

				return {
					pageSize: 'A4',
					pageMargins: [40, 44, 40, 44],
					defaultStyle: { font: 'NotoSansSC', fontSize: 10.5, color: '#1c1c1e' },
					content: content
				};
			}

			/* ---------- Markdown 导出 ---------- */

			function truncateUtf8(text, maxBytes) {
				var out = '';
				var bytes = 0;
				var i = 0;
				while (i < text.length && bytes < maxBytes) {
					var c = text.charCodeAt(i);
					var unit;
					var size;
					if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length) {
						var d = text.charCodeAt(i + 1);
						if (d >= 0xdc00 && d <= 0xdfff) {
							unit = text.substr(i, 2);
							size = 4;
							i += 2;
						} else {
							unit = text.charAt(i);
							size = 3;
							i += 1;
						}
					} else {
						unit = text.charAt(i);
						size = c < 0x80 ? 1 : (c < 0x800 ? 2 : 3);
						i += 1;
					}
					if (bytes + size > maxBytes) break;
					out += unit;
					bytes += size;
				}
				return out;
			}

			function safeFileName(name, fallback) {
				var s = cleanText(name || '')
					.replace(/[\\/:*?"<>|()#\[\]\u0000-\u001f]/g, '')
					.replace(/\s+/g, '-')
					.replace(/-+/g, '-')
					.replace(/^[.\-]+|[.\-]+$/g, '');
				return truncateUtf8(s || fallback || 'note', 72);
			}

			function yamlValue(value) {
				return JSON.stringify(cleanText(value || ''));
			}

			function noteFrontMatter(entry) {
				var lines = [
					'---',
					'title: ' + yamlValue(entry.title),
					'category: ' + yamlValue(entry.section),
					'meta: ' + yamlValue(entry.meta)
				];
				if (entry.updatedAt) lines.push('updated: ' + yamlValue(formatDate(entry.updatedAt)));
				lines.push('tags: ["集美阿尔勒", "观展笔记"]', '---', '');
				return lines.join('\n');
			}

			function entryMarkdown(entry, images, level) {
				var prefix = new Array(level + 1).join('#');
				var lines = [prefix + ' ' + entry.title, ''];
				if (entry.meta) lines.push('*' + entry.meta + '*', '');
				if (entry.text && entry.text.trim()) lines.push(entry.text, '');
				if (images.length) {
					lines.push(prefix + '# 照片', '');
					images.forEach(function (image) {
						lines.push('![' + image.alt + '](' + image.path + ')', '');
					});
				}
				return lines.join('\n');
			}

			function imagePath(img) {
				return 'attachments/' + safeFileName(img.id || 'photo', 'photo') + '.jpg';
			}

			function collectImages(entry, files, seen, inline) {
				return entry.images.map(function (img, i) {
					var path = inline ? dataUrlFromImage(img) : imagePath(img);
					if (!inline && !seen[path]) {
						seen[path] = true;
						files.push({ path: path, data: img.bytes });
					}
					return { path: path, alt: '照片 ' + (i + 1) };
				});
			}

			function buildVaultFiles(entries) {
				var files = [];
				var seen = {};
				var links = [];
				entries.forEach(function (entry, index) {
					var name = ('000' + (index + 1)).slice(-3) + '-' + safeFileName(entry.title, '笔记' + (index + 1)) + '.md';
					var images = collectImages(entry, files, seen, false);
					files.push({ path: name, data: noteFrontMatter(entry) + entryMarkdown(entry, images, 1) });
					links.push((index + 1) + '. [' + entry.title.replace(/([\[\]])/g, '\\$1') + '](' + name + ')');
				});
				var indexBody = [
					'# 2026 集美·阿尔勒 · 我的观展笔记',
					'',
					'导出于 ' + formatDate(Date.now()) + '，共 ' + entries.length + ' 条笔记。',
					'',
					'## 目录',
					''
				].concat(links, [
					'',
					'> 图片位于 `attachments/`，解压后导入支持 Markdown 的笔记软件即可继续编辑。',
					''
				]);
				files.unshift({ path: '00-索引.md', data: indexBody.join('\n') });
				return files;
			}

			function buildSingleFiles(entries) {
				var files = [];
				var seen = {};
				var lines = [
					'# 我的观展笔记',
					'',
					'2026 集美·阿尔勒影像艺术季 · 导出于 ' + formatDate(Date.now()),
					''
				];
				var lastSection = '';
				entries.forEach(function (entry) {
					if (entry.section !== lastSection) {
						lines.push('## ' + entry.section, '');
						lastSection = entry.section;
					}
					var images = collectImages(entry, files, seen, false);
					lines.push(entryMarkdown(entry, images, 3), '');
				});
				files.push({ path: '集美阿尔勒2026-我的笔记.md', data: lines.join('\n') });
				return files;
			}

			function buildInlineFiles(entries) {
				var lines = [
					'# 我的观展笔记',
					'',
					'2026 集美·阿尔勒影像艺术季 · 导出于 ' + formatDate(Date.now()),
					''
				];
				var lastSection = '';
				entries.forEach(function (entry) {
					if (entry.section !== lastSection) {
						lines.push('## ' + entry.section, '');
						lastSection = entry.section;
					}
					var images = collectImages(entry, [], {}, true);
					lines.push(entryMarkdown(entry, images, 3), '');
				});
				return [{ path: '集美阿尔勒2026-我的笔记.md', data: lines.join('\n') }];
			}

			function buildMarkdownFiles(entries, mode) {
				if (mode === 'md-vault') return buildVaultFiles(entries);
				if (mode === 'md-inline') return buildInlineFiles(entries);
				return buildSingleFiles(entries);
			}

			/* ---------- ZIP 打包 ---------- */

			var CRC_TABLE = (function () {
				var table = new Uint32Array(256);
				for (var n = 0; n < 256; n++) {
					var c = n;
					for (var k = 0; k < 8; k++) {
						c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
					}
					table[n] = c >>> 0;
				}
				return table;
			})();

			function crc32(bytes) {
				var c = 0xffffffff;
				for (var i = 0; i < bytes.length; i++) {
					c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
				}
				return (c ^ 0xffffffff) >>> 0;
			}

			function utf8Bytes(text) {
				if (typeof TextEncoder === 'function') return new TextEncoder().encode(text);
				var out = [];
				for (var i = 0; i < text.length; i++) {
					var c = text.charCodeAt(i);
					if (c >= 0xd800 && c <= 0xdbff && i + 1 < text.length) {
						var d = text.charCodeAt(i + 1);
						if (d >= 0xdc00 && d <= 0xdfff) {
							var cp = 0x10000 + ((c - 0xd800) << 10) + (d - 0xdc00);
							out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
							i++;
							continue;
						}
					}
					if (c < 0x80) out.push(c);
					else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
					else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
				}
				return new Uint8Array(out);
			}

			function zipDateTime(d) {
				var year = Math.max(1980, d.getFullYear());
				return {
					time: (d.getHours() << 11) | (d.getMinutes() << 5) | Math.floor(d.getSeconds() / 2),
					date: ((year - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()
				};
			}

			function createZip(files) {
				var parts = [];
				var central = [];
				var offset = 0;
				var stamp = zipDateTime(new Date());

				files.forEach(function (file) {
					var nameBytes = utf8Bytes(file.path);
					var data = typeof file.data === 'string' ? utf8Bytes(file.data) : file.data;
					var crc = crc32(data);

					var local = new Uint8Array(30 + nameBytes.length);
					var lv = new DataView(local.buffer);
					lv.setUint32(0, 0x04034b50, true);
					lv.setUint16(4, 20, true);
					lv.setUint16(6, 0x0800, true);
					lv.setUint16(8, 0, true);
					lv.setUint16(10, stamp.time, true);
					lv.setUint16(12, stamp.date, true);
					lv.setUint32(14, crc, true);
					lv.setUint32(18, data.length, true);
					lv.setUint32(22, data.length, true);
					lv.setUint16(26, nameBytes.length, true);
					lv.setUint16(28, 0, true);
					local.set(nameBytes, 30);
					parts.push(local, data);

					var dir = new Uint8Array(46 + nameBytes.length);
					var dv = new DataView(dir.buffer);
					dv.setUint32(0, 0x02014b50, true);
					dv.setUint16(4, 20, true);
					dv.setUint16(6, 20, true);
					dv.setUint16(8, 0x0800, true);
					dv.setUint16(10, 0, true);
					dv.setUint16(12, stamp.time, true);
					dv.setUint16(14, stamp.date, true);
					dv.setUint32(16, crc, true);
					dv.setUint32(20, data.length, true);
					dv.setUint32(24, data.length, true);
					dv.setUint16(28, nameBytes.length, true);
					dv.setUint16(30, 0, true);
					dv.setUint16(32, 0, true);
					dv.setUint16(34, 0, true);
					dv.setUint16(36, 0, true);
					dv.setUint32(38, 0, true);
					dv.setUint32(42, offset, true);
					dir.set(nameBytes, 46);
					central.push(dir);

					offset += local.length + data.length;
				});

				var centralSize = 0;
				central.forEach(function (dir) { centralSize += dir.length; });

				var end = new Uint8Array(22);
				var ev = new DataView(end.buffer);
				ev.setUint32(0, 0x06054b50, true);
				ev.setUint16(4, 0, true);
				ev.setUint16(6, 0, true);
				ev.setUint16(8, files.length, true);
				ev.setUint16(10, files.length, true);
				ev.setUint32(12, centralSize, true);
				ev.setUint32(16, offset, true);
				ev.setUint16(20, 0, true);

				return new Blob(parts.concat(central, [end]), { type: 'application/zip' });
			}

			function downloadBlob(blob, filename) {
				var url = URL.createObjectURL(blob);
				var a = document.createElement('a');
				a.href = url;
				a.download = filename;
				document.body.appendChild(a);
				a.click();
				document.body.removeChild(a);
				setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
			}

			function setExportBusy(busy, text) {
				el.exportBtn.classList.toggle('busy', !!busy);
				el.progress.classList.toggle('show', !!busy);
				if (busy && text && el.progressText) el.progressText.textContent = text;
			}

			function startExport(mode) {
				if (!state.available) {
					toast('浏览器存储不可用，无法导出');
					return;
				}
				if (el.exportBtn.classList.contains('busy')) return;

				var isPdf = mode === 'pdf';
				setExportBusy(true, isPdf ? '正在生成 PDF，请稍候…' : '正在整理笔记与图片，请稍候…');

				DB.getAllNotes().then(function (notes) {
					var active = (notes || []).filter(hasContent);
					if (!active.length) return { empty: true };
					return collectExportData(active).then(function (entries) {
						if (!entries.length) return { empty: true };
						if (isPdf) {
							return loadPdfLib().then(function () {
								return pdfMake.createPdf(buildDocDefinition(entries)).download('集美阿尔勒2026-我的笔记.pdf');
							});
						}
						var files = buildMarkdownFiles(entries, mode);
						if (mode === 'md-inline') {
							var first = files[0];
							var blob = typeof first.data === 'string'
								? new Blob([first.data], { type: 'text/markdown;charset=utf-8' })
								: first.data;
							downloadBlob(blob, first.path);
						} else {
							downloadBlob(createZip(files), '集美阿尔勒2026-我的笔记-markdown.zip');
						}
					});
				}).then(function (res) {
					setExportBusy(false);
					if (res && res.empty) toast('还没有可导出的笔记');
					else toast(isPdf ? 'PDF 已导出' : 'Markdown 已导出');
				}).catch(function (err) {
					setExportBusy(false);
					var msg = (err && err.message === 'CDN 加载失败')
						? '导出组件加载失败，请联网后重试'
						: '导出失败，请重试';
					toast(msg);
					console.error('[NotesApp] export failed', err);
				});
			}

			function closeExportMenu() {
				if (!el.exportMenu) return;
				el.exportMenu.classList.remove('open');
				el.exportBtn.setAttribute('aria-expanded', 'false');
			}

			el.exportBtn.addEventListener('click', function (e) {
				e.stopPropagation();
				if (el.exportBtn.classList.contains('busy')) return;
				if (!state.available) {
					toast('浏览器存储不可用，无法导出');
					return;
				}
				if (!el.exportMenu) {
					startExport('pdf');
					return;
				}
				var open = el.exportMenu.classList.contains('open');
				el.exportMenu.classList.toggle('open', !open);
				el.exportBtn.setAttribute('aria-expanded', open ? 'false' : 'true');
			});

			document.addEventListener('click', function (e) {
				if (!el.exportMenu || !el.exportMenu.classList.contains('open')) return;
				if (el.exportMenu.contains(e.target) || el.exportBtn.contains(e.target)) return;
				closeExportMenu();
			});

			if (el.exportMenu) {
				Array.prototype.forEach.call(el.exportMenu.querySelectorAll('[data-export-mode]'), function (btn) {
					btn.addEventListener('click', function () {
						var mode = btn.getAttribute('data-export-mode');
						closeExportMenu();
						startExport(mode);
					});
				});
			}

			/* ---------- 启动 ---------- */

			function init() {
				registerItems();

				DB.open().then(function (db) {
					state.db = db;
					state.available = true;
					return DB.getAllNotes();
				}).then(function (notes) {
					applyNoteIndex(notes || []);
					refreshNotesTab();
				}).catch(function (err) {
					state.available = false;
					state.items.forEach(function (item) {
						item.btn.classList.add('disabled');
						item.btn.title = '浏览器存储不可用，无法保存笔记';
					});
					el.exportBtn.classList.add('disabled');
					el.exportBtn.title = '浏览器存储不可用，无法导出';
					closeExportMenu();
					console.warn('[NotesApp] IndexedDB unavailable', err);
				});
			}

			init();
		})();

		(function () {
			'use strict';

			var subscribeLink = document.querySelector('[data-calendar-subscribe]');
			var downloadLink = document.querySelector('[data-calendar-download]');
			var copyBtn = document.querySelector('[data-calendar-copy]');
			var urlNode = document.querySelector('[data-calendar-url]');
			var urlBox = urlNode && urlNode.parentElement;
			var hint = document.querySelector('[data-calendar-hint]');
			if (!subscribeLink || !downloadLink || !copyBtn || !urlNode || !urlBox || !hint) return;

			var icsUrl;
			try {
				icsUrl = new URL('opening-week.ics', location.href).href;
			} catch (e) {
				return;
			}

			var remote = /^https?:\/\//.test(icsUrl);
			if (remote) {
				subscribeLink.href = icsUrl.replace(/^https?:\/\//, 'webcal://');
				subscribeLink.title = '在日历应用中订阅 ' + icsUrl;
				downloadLink.href = icsUrl;
				urlNode.textContent = icsUrl;
				subscribeLink.hidden = false;
				copyBtn.hidden = false;
				urlBox.hidden = false;
				hint.hidden = true;
			} else {
				downloadLink.href = 'opening-week.ics';
				subscribeLink.hidden = true;
				copyBtn.hidden = true;
				urlBox.hidden = true;
				hint.hidden = false;
			}

			function copyText(text) {
				if (navigator.clipboard && navigator.clipboard.writeText) {
					return navigator.clipboard.writeText(text);
				}
				return new Promise(function (resolve, reject) {
					var ta = document.createElement('textarea');
					ta.value = text;
					ta.setAttribute('readonly', '');
					ta.style.position = 'fixed';
					ta.style.top = '-1000px';
					document.body.appendChild(ta);
					ta.select();
					var ok = false;
					try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
					document.body.removeChild(ta);
					if (ok) resolve(); else reject(new Error('copy failed'));
				});
			}

			copyBtn.addEventListener('click', function () {
				copyText(icsUrl).then(function () {
					var previous = copyBtn.textContent;
					copyBtn.textContent = '已复制';
					setTimeout(function () { copyBtn.textContent = previous; }, 1600);
				}).catch(function () {
					var previous = copyBtn.textContent;
					copyBtn.textContent = '复制失败，请手动选择';
					setTimeout(function () { copyBtn.textContent = previous; }, 2200);
				});
			});
		})();
	