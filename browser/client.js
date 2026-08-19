/** Browser half of langsearch-dsh: the LangSearch card on Settings → Plugins.
 *
 * Hand-built classic-script bundle consumed by the DSH web shell module table
 * (window.__ModuleLoader__). The card stages edits over the `langsearch`
 * settings namespace and writes the API key through the credentials domain,
 * addressed by the reference the section names — the key literal never rides
 * a settings response.
 */
window.__ModuleLoader__.load({
	id: "langsearch-dsh",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		let react = require("react");
		let primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		let runtime = require("@deepseek-ai/dsh-client-runtime/client");
		const e = react.createElement;

		//#region css
		const css = ".lsds_card{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);border-radius:12px;list-style:none;transition:border-color .16s,background .16s}.lsds_card:hover{border-color:var(--dsw-alias-label-dimmed)}.lsds_cardOpen{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-label-dimmed)}.lsds_header{appearance:none;width:100%;font:inherit;color:inherit;text-align:left;cursor:pointer;background:0 0;border:0;border-radius:12px;align-items:center;gap:12px;padding:14px 16px;display:flex}.lsds_header:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}.lsds_headText{flex-direction:column;flex:1;gap:4px;min-width:0;display:flex}.lsds_name{color:var(--dsw-alias-label-primary);font-size:15px;font-weight:600;line-height:1.4}.lsds_description{color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:1.5}.lsds_chevron{color:var(--dsw-alias-label-tertiary);flex:none;transition:transform .16s}.lsds_chevronOpen{transform:rotate(180deg)}.lsds_body{border-top:1px solid var(--dsw-alias-border-l2);margin:0 16px;padding-bottom:8px}.lsds_readOnly{color:var(--dsw-alias-label-tertiary);margin:12px 0 0;font-size:12px;line-height:1.5}.lsds_pending{white-space:nowrap;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary);border-radius:999px;flex:none;padding:1px 8px;font-size:11px;font-weight:500;line-height:17px}.lsds_footer{border-top:1px solid var(--dsw-alias-border-l2);justify-content:flex-end;align-items:center;gap:8px;padding:12px 0 4px;display:flex}.lsds_failed{min-width:0;color:var(--dsw-alias-label-error);flex:1;margin:0;font-size:12px;line-height:1.5}.lsds_discard,.lsds_save{appearance:none;font:inherit;cursor:pointer;border:1px solid #0000;border-radius:8px;padding:5px 14px;font-size:13px;line-height:1.5}.lsds_discard{border-color:var(--dsw-alias-border-l2);color:var(--dsw-alias-label-secondary);background:0 0}.lsds_discard:disabled{cursor:default;opacity:.5}.lsds_save{background:var(--dsw-alias-button-primary-fill);color:var(--dsw-alias-label-primary-foreground);border-color:#0000}.lsds_save:disabled{cursor:default;opacity:.5}.lsds_field{flex-direction:column;gap:6px;padding:12px 0;display:flex}.lsds_field+.lsds_field{border-top:1px solid var(--dsw-alias-border-l2)}.lsds_head{align-items:center;gap:8px;display:flex}.lsds_label{min-width:0;color:var(--dsw-alias-label-primary);flex:1;font-size:13px;font-weight:500;line-height:1.5}.lsds_badges{align-items:center;gap:8px;display:inline-flex}.lsds_badge{white-space:nowrap;background:var(--dsw-alias-bg-module-platform);color:var(--dsw-alias-label-secondary);border-radius:999px;padding:1px 8px;font-size:11px;font-weight:500;line-height:17px}.lsds_badgeMuted{white-space:nowrap;color:var(--dsw-alias-label-tertiary);border-radius:999px;padding:1px 8px;font-size:11px;line-height:17px}.lsds_reset{font:inherit;color:var(--dsw-alias-label-secondary);cursor:pointer;background:0 0;border:none;padding:0;font-size:12px;line-height:1.5}.lsds_reset:hover:not(:disabled){color:var(--dsw-alias-label-primary)}.lsds_reset:disabled{cursor:default}.lsds_input{border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-bg-layer-3);height:34px;font:inherit;color:var(--dsw-alias-label-primary);border-radius:8px;padding:0 12px;font-size:13px;line-height:1.5;width:100%;box-sizing:border-box;max-width:360px}.lsds_input:focus-visible{border-color:var(--dsw-alias-brand-primary);outline:none}.lsds_input:disabled{color:var(--dsw-alias-label-tertiary);cursor:default}.lsds_inputInvalid{border-color:var(--dsw-alias-label-error)}.lsds_invalid{color:var(--dsw-alias-label-error);margin:0;font-size:12px;line-height:1.5}.lsds_hint{color:var(--dsw-alias-label-tertiary);margin:0;font-size:12px;line-height:1.5}";
		const cssTag = "langsearch-dsh/client.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(cssTag) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "langsearch-dsh";
			tag.dataset.pluginCss = cssTag;
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		//#endregion

		//#region locales
		/** Dictionary namespace owned by this plugin. */
		const NS = "langsearch";
		const en = {
			title: "LangSearch",
			description: "Web search backend for web_search and langsearch_search.",
			expand: "Show settings",
			collapse: "Hide settings",
			save: "Save",
			saving: "Saving…",
			discard: "Discard",
			unsaved: "Unsaved",
			saveFailed: "The deployment did not accept these values; they were left for you to correct.",
			readOnly: "This deployment stores settings read-only.",
			overridden: "Overridden",
			reset: "Reset to default",
			invalidNumber: "Enter a number, or leave blank to use the default.",
			apiKey: "API key",
			apiKeyHint: "Stored outside the settings file. Leave blank to keep the current key.",
			apiKeySet: "A key is configured.",
			apiKeyUnset: "No key is configured; search is unavailable until one is.",
			apiKeyEnvLocked: "The dsh process supplies this key read-only from its environment, so saving is blocked while that variable is set. Remove it in the shell you start dsh from, then retry.",
			keyStored: "Stored key",
			baseURL: "Endpoint",
			baseURLHint: "API origin. Defaults to https://api.langsearch.com; change only if you know why.",
			tier: "Rate-limit tier",
			tierHint: "Your LangSearch account tier by cumulative recharge. The client paces searches at the tier's rate (Free 1/s, Tier 1 5/s, Tier 2 10/s, Tier 3 30/s) to avoid upstream 429s.",
			timeoutMs: "Timeout (ms)",
			timeoutMsHint: "How long one search request may run before it is aborted.",
			maxSummaryChars: "Summary cap (chars)",
			maxSummaryCharsHint: "Per-result long-summary length for langsearch_search; 0 disables summaries."
		};
		const zh = {
			title: "LangSearch",
			description: "web_search 与 langsearch_search 的搜索后端。",
			expand: "展开设置",
			collapse: "收起设置",
			save: "保存",
			saving: "保存中…",
			discard: "放弃修改",
			unsaved: "未保存",
			saveFailed: "本部署没有接受这些值，已保留供你修改。",
			readOnly: "本部署的设置为只读。",
			overridden: "已覆盖",
			reset: "恢复默认",
			invalidNumber: "请填数字；留空表示使用默认值。",
			apiKey: "API Key",
			apiKeyHint: "不写入设置文件；留空表示保持当前密钥。",
			apiKeySet: "已配置密钥。",
			apiKeyUnset: "未配置密钥；配置之前搜索不可用。",
			apiKeyEnvLocked: "启动 dsh 的进程通过环境变量提供了该密钥（只读，优先于凭证存储），保存会被拒绝；请在你启动 dsh 的终端中删除该环境变量后重试。",
			keyStored: "已存储的密钥",
			baseURL: "接口地址",
			baseURLHint: "API 地址，默认 https://api.langsearch.com，如无必要请勿修改。",
			tier: "限流等级",
			tierHint: "按账户累计充值对应的 LangSearch 等级。客户端会按该等级限速（Free 1次/秒、Tier 1 5次/秒、Tier 2 10次/秒、Tier 3 30次/秒），避免触发上游 429。",
			timeoutMs: "超时（毫秒）",
			timeoutMsHint: "单次搜索请求允许运行多久，超时即中止。",
			maxSummaryChars: "摘要长度上限（字符）",
			maxSummaryCharsHint: "langsearch_search 每条结果长摘要的长度上限；0 表示不请求摘要。"
		};
		//#endregion

		/** Rate-limit tier choices (mirror of lib/client.js LANGSEARCH_TIER_LIMITS). */
		const TIER_OPTIONS = [
			{ value: "free", label: "Free Tier (1 req/s)" },
			{ value: "tier1", label: "Tier 1 (5 req/s)" },
			{ value: "tier2", label: "Tier 2 (10 req/s)" },
			{ value: "tier3", label: "Tier 3 (30 req/s)" }
		];
		//#region fields
		/** A staged value field: label, staged text, override badge + reset, hint/invalid. */
		function ValueField(props) {
			return e("div", { className: "lsds_field" },
				e("div", { className: "lsds_head" },
					e("label", { className: "lsds_label", htmlFor: props.id }, props.label),
					props.overridden
						? e("span", { className: "lsds_badges" },
							e("span", { className: "lsds_badge" }, props.overriddenLabel),
							e("button", {
								type: "button",
								className: "lsds_reset",
								disabled: props.disabled,
								onClick: props.onReset
							}, props.resetLabel))
						: null),
				e("input", {
					id: props.id,
					className: props.invalid ? "lsds_input lsds_inputInvalid" : "lsds_input",
					type: "text",
					...props.numeric === true ? { inputMode: "numeric" } : {},
					...props.invalid ? { "aria-invalid": true } : {},
					value: props.text,
					placeholder: props.placeholder ?? "",
					disabled: props.disabled,
					onChange: (event) => { props.onEdit(event.target.value); }
				}),
				e("p", { className: props.invalid ? "lsds_invalid" : "lsds_hint" }, props.invalid ? props.invalidLabel : props.hint));
		}
		/** A staged select field: label, staged option, override badge + reset, hint. */
		function SelectField(props) {
			return e("div", { className: "lsds_field" },
				e("div", { className: "lsds_head" },
					e("label", { className: "lsds_label", htmlFor: props.id }, props.label),
					props.overridden
						? e("span", { className: "lsds_badges" },
							e("span", { className: "lsds_badge" }, props.overriddenLabel),
							e("button", {
								type: "button",
								className: "lsds_reset",
								disabled: props.disabled,
								onClick: props.onReset
							}, props.resetLabel))
						: null),
				e("select", {
					id: props.id,
					className: "lsds_input",
					value: props.text,
					disabled: props.disabled,
					onChange: (event) => { props.onEdit(event.target.value); }
				}, props.options.map((option) => e("option", { key: option.value, value: option.value }, option.label))),
				e("p", { className: "lsds_hint" }, props.hint));
		}
		/** A write-only credential control: always writable, starts blank, reports configured state. */
		function SecretField(props) {
			const error = props.error !== void 0 && props.error !== "" ? props.error : "";
			return e("div", { className: "lsds_field" },
				e("div", { className: "lsds_head" },
					e("label", { className: "lsds_label", htmlFor: props.id }, props.label),
					e("span", { className: "lsds_badges" },
						e("span", { className: props.configured ? "lsds_badge" : "lsds_badgeMuted" }, props.stateLabel))),
				e("input", {
					id: props.id,
					className: error !== "" ? "lsds_input lsds_inputInvalid" : "lsds_input",
					type: "password",
					autoComplete: "off",
					value: props.text,
					placeholder: props.placeholder ?? "",
					disabled: props.disabled,
					onChange: (event) => { props.onEdit(event.target.value); }
				}),
				error !== ""
					? e("p", { className: "lsds_invalid", role: "alert" }, error)
					: e("p", { className: "lsds_hint" }, props.hint));
		}
		//#endregion

		//#region card-form
		/** A whole-number field spec: an empty draft clears the field. */
		function numberField(field) {
			return {
				field,
				format: (value) => typeof value === "number" ? String(value) : "",
				parse: (text) => {
					const trimmed = text.trim();
					if (trimmed === "") return { kind: "clear" };
					const parsed = Number(trimmed);
					return Number.isFinite(parsed) ? { kind: "set", value: parsed } : void 0;
				}
			};
		}
		/** A free-text field spec: an empty draft clears the field. */
		function textField(field) {
			return {
				field,
				format: (value) => typeof value === "string" ? value : "",
				parse: (text) => {
					const trimmed = text.trim();
					return trimmed === "" ? { kind: "clear" } : { kind: "set", value: trimmed };
				}
			};
		}
		/** A fixed-choice field spec: the staged draft is always one of the option values. */
		function enumField(field, values) {
			const allowed = new Set(values);
			return {
				field,
				values,
				format: (value) => typeof value === "string" && allowed.has(value) ? value : values[0],
				parse: (text) => allowed.has(text) ? { kind: "set", value: text } : void 0
			};
		}
		/** Stages one card's edits over one settings namespace and writes them on save. */
		class CardForm {
			constructor(scope, specs, secrets = []) {
				this.scope = scope;
				this.specs = new Map(specs.map((spec) => [spec.field, spec]));
				this.secretSpecs = new Map(secrets.map((spec) => [spec.field, spec]));
				this.staged = new Map();
				this.listeners = new Set();
				this.saving = false;
				this.failed = false;
				scope.subscribe(() => { this.publish(); });
			}
			bind(project) {
				const store = (0, runtime.createSnapshotStore)(project());
				this.listeners.add(() => { store.set(project()); });
				return store;
			}
			shell() {
				const snapshot = this.scope.getSnapshot();
				const plan = this.plan();
				return {
					available: snapshot.status === "ready",
					writable: snapshot.writable,
					dirty: plan.length > 0,
					invalid: plan.some((item) => item.run === void 0),
					saving: this.saving,
					failed: this.failed
				};
			}
			field(name) {
				const staged = this.staged.get(name);
				if (this.secretSpecs.has(name)) return {
					text: staged?.text ?? "",
					overridden: false,
					invalid: false
				};
				const spec = this.specs.get(name);
				if (staged === void 0) return {
					text: spec.format(this.sectionValue(name)),
					overridden: this.stored(name),
					invalid: false
				};
				const write = staged.clear ? { kind: "clear" } : spec.parse(staged.text);
				return {
					text: staged.text,
					overridden: write?.kind === "set",
					invalid: write === void 0
				};
			}
			actions() {
				return {
					edit: (name, text) => { this.stage(name, { text, clear: false }); },
					resetField: (name) => {
						this.stage(name, { text: this.specs.get(name).format(this.baseValue(name)), clear: true });
					},
					save: () => { this.save(); },
					discard: () => {
						if (this.staged.size === 0 && !this.failed) return;
						this.staged.clear();
						this.failed = false;
						this.publish();
					}
				};
			}
			async save() {
				const plan = this.plan();
				const writes = plan.flatMap((item) => item.run === void 0 ? [] : [item.run]);
				if (plan.length === 0 || this.saving || writes.length !== plan.length) return;
				this.saving = true;
				this.failed = false;
				this.publish();
				let landed = true;
				for (const write of writes) landed = await write() && landed;
				if (landed) this.staged.clear();
				this.saving = false;
				this.failed = !landed;
				this.publish();
			}
			plan() {
				const plan = [];
				for (const [name, staged] of this.staged) {
					const secret = this.secretSpecs.get(name);
					if (secret !== void 0) {
						const value = staged.text.trim();
						if (value !== "") plan.push({ field: name, run: () => secret.write(value) });
						continue;
					}
					const spec = this.specs.get(name);
					if (staged.clear) {
						if (this.stored(name)) plan.push({ field: name, run: () => this.clear(name) });
						continue;
					}
					if (staged.text === spec.format(this.sectionValue(name))) continue;
					const write = spec.parse(staged.text);
					if (write === void 0) plan.push({ field: name, run: void 0 });
					else if (write.kind === "clear") plan.push({ field: name, run: () => this.clear(name) });
					else plan.push({ field: name, run: () => this.store(name, write.value) });
				}
				return plan;
			}
			async clear(name) {
				await this.scope.unset(name);
				return !this.stored(name);
			}
			async store(name, value) {
				await this.scope.set(name, value);
				const user = this.userLayer();
				return user !== void 0 && user[name] === value;
			}
			stage(name, edit) {
				this.staged.set(name, edit);
				this.failed = false;
				this.publish();
			}
			snapshotOf() {
				return this.scope.getSnapshot();
			}
			sectionValue(name) {
				return this.snapshotOf().value?.[name];
			}
			baseValue(name) {
				return this.snapshotOf().base?.[name];
			}
			userLayer() {
				return this.snapshotOf().user;
			}
			stored(name) {
				const user = this.userLayer();
				return user !== void 0 && Object.hasOwn(user, name);
			}
			publish() {
				for (const listener of this.listeners) listener();
			}
		}
		//#endregion

		//#region controller
		/** Settings namespace of the LangSearch provider (spelled here, not imported). */
		const LANGSEARCH_NS = "langsearch";
		/** Credential reference the provider resolves when the section names none. */
		const DEFAULT_API_KEY_REF = "LANGSEARCH_API_KEY";
		/** Form field the credential control stages under. */
		const API_KEY_FIELD = "apiKey";
		/** The LangSearch card's staged form over the `langsearch` settings namespace. */
		class LangSearchCardController {
			constructor(scope, api) {
				this.scope = scope;
				this.api = api;
				this.credential = { ref: "", configured: false, writable: true };
				this.keyError = "";
				this.form = new CardForm(scope, [textField("baseURL"), enumField("tier", TIER_OPTIONS.map((option) => option.value)), numberField("timeoutMs"), numberField("maxSummaryChars")], [{
					field: API_KEY_FIELD,
					write: (text) => this.writeKey(text)
				}]);
				this.store = this.form.bind(() => this.projection());
				scope.subscribe(() => { this.readCredential(); });
				this.readCredential();
			}
			projection() {
				return {
					...this.form.shell(),
					baseURL: this.form.field("baseURL"),
					tier: this.form.field("tier"),
					timeoutMs: this.form.field("timeoutMs"),
					maxSummaryChars: this.form.field("maxSummaryChars"),
					apiKey: this.form.field(API_KEY_FIELD),
					apiKeyConfigured: this.credential.configured,
					apiKeyWritable: this.credential.writable,
					apiKeyRef: this.credential.ref,
					keyError: this.keyError
				};
			}
			/** The credential reference the section names, or the provider's default. */
			refOf() {
				const declared = this.scope.getSnapshot().value?.apiKeyEnv;
				return typeof declared === "string" && declared.length > 0 ? declared : DEFAULT_API_KEY_REF;
			}
			async readCredential() {
				const ref = this.refOf();
				if (ref !== this.credential.ref) {
					this.credential = { ref, configured: false, writable: true };
					this.form.publish();
				}
				let response;
				try {
					response = await this.api.credentials.describe({ refs: [ref] });
				} catch (_credentialReadFailure) {
					return;
				}
				if (!response.result.ok || ref !== this.refOf()) return;
				const view = response.result.value.credentials[ref];
				const next = {
					ref,
					configured: view?.configured ?? false,
					writable: view?.writable ?? true
				};
				if (next.writable) this.keyError = "";
				if (next.configured === this.credential.configured && next.writable === this.credential.writable) return;
				this.credential = next;
				this.form.publish();
			}
			/** Re-read after the Host reports a change to a credential reference. */
			refreshCredential(ref) {
				if (ref !== this.credential.ref) return;
				this.readCredential();
			}
			/** Write the staged key, then re-read whether the Host now holds one. */
			async writeKey(value) {
				let refusal;
				try {
					const response = await this.api.credentials.set({ ref: this.refOf(), value });
					// The web RPC resolves (not throws) when the host refuses a
					// write, carrying the reason in the envelope — inspect it or
					// the refused save would look successful.
					const result = response?.result;
					if (result?.ok !== true) {
						const error = result?.error;
						refusal = error?.message || error?.code || "The deployment rejected the key write.";
					}
				} catch (failure) {
					refusal = failure instanceof Error ? failure.message : String(failure);
				}
				this.keyError = refusal !== void 0 ? refusal : "";
				await this.readCredential();
				return refusal === void 0;
			}
			inject() {
				const actions = this.form.actions();
				return {
					hooks: { langSearchCard: this.store },
					edit: (name, text) => {
						if (name === API_KEY_FIELD) this.keyError = "";
						actions.edit(name, text);
					},
					save: actions.save,
					resetField: actions.resetField,
					discard: () => {
						this.keyError = "";
						actions.discard();
					}
				};
			}
		}
		//#endregion

		//#region card component
		/** Render the LangSearch card: key control plus endpoint and budget fields. */
		function LangSearchCard(props) {
			const { t } = props;
			const state = props.useLangSearchCard((snapshot) => snapshot);
			const [open, setOpen] = react.useState(false);
			if (!state.available) return null;
			const title = t("title");
			const blocked = !state.dirty || state.invalid || state.saving;
			const disabled = !state.writable;
			return e("li", { className: open ? "lsds_card lsds_cardOpen" : "lsds_card" },
				e("button", {
					type: "button",
					className: "lsds_header",
					"aria-expanded": open,
					"aria-label": `${t(open ? "collapse" : "expand")}: ${title}`,
					onClick: () => { setOpen(!open); }
				},
					e("span", { className: "lsds_headText" },
						e("span", { className: "lsds_name" }, title),
						e("span", { className: "lsds_description" }, t("description"))),
					state.dirty ? e("span", { className: "lsds_pending" }, t("unsaved")) : null,
					e(primitives.IconChevronDownOutline14, { className: open ? "lsds_chevron lsds_chevronOpen" : "lsds_chevron" })),
				open ? e("div", { className: "lsds_body" },
					!state.writable ? e("p", { className: "lsds_readOnly", role: "status" }, t("readOnly")) : null,
					e(SecretField, {
						id: "plugin-config-langsearch-key",
						label: t("apiKey"),
						hint: state.apiKeyWritable ? t("apiKeyHint") : t("apiKeyEnvLocked"),
						error: state.keyError,
						placeholder: state.apiKeyConfigured ? t("keyStored") : "",
						disabled: !state.writable,
						text: state.apiKey.text,
						configured: state.apiKeyConfigured,
						stateLabel: state.apiKeyConfigured ? t("apiKeySet") : t("apiKeyUnset"),
						onEdit: (text) => { props.edit(API_KEY_FIELD, text); }
					}),
					e(ValueField, {
						id: "plugin-config-langsearch-endpoint",
						label: t("baseURL"),
						hint: t("baseURLHint"),
						overriddenLabel: t("overridden"),
						resetLabel: t("reset"),
						invalidLabel: t("invalidNumber"),
						disabled,
						...state.baseURL,
						onEdit: (text) => { props.edit("baseURL", text); },
						onReset: () => { props.resetField("baseURL"); }
					}),
					e(SelectField, {
						id: "plugin-config-langsearch-tier",
						label: t("tier"),
						hint: t("tierHint"),
						options: TIER_OPTIONS,
						overriddenLabel: t("overridden"),
						resetLabel: t("reset"),
						disabled,
						...state.tier,
						onEdit: (text) => { props.edit("tier", text); },
						onReset: () => { props.resetField("tier"); }
					}),
					e(ValueField, {
						id: "plugin-config-langsearch-timeout",
						label: t("timeoutMs"),
						hint: t("timeoutMsHint"),
						overriddenLabel: t("overridden"),
						resetLabel: t("reset"),
						invalidLabel: t("invalidNumber"),
						numeric: true,
						disabled,
						...state.timeoutMs,
						onEdit: (text) => { props.edit("timeoutMs", text); },
						onReset: () => { props.resetField("timeoutMs"); }
					}),
					e(ValueField, {
						id: "plugin-config-langsearch-summary-cap",
						label: t("maxSummaryChars"),
						hint: t("maxSummaryCharsHint"),
						overriddenLabel: t("overridden"),
						resetLabel: t("reset"),
						invalidLabel: t("invalidNumber"),
						numeric: true,
						disabled,
						...state.maxSummaryChars,
						onEdit: (text) => { props.edit("maxSummaryChars", text); },
						onReset: () => { props.resetField("maxSummaryChars"); }
					}),
					e("div", { className: "lsds_footer" },
						state.failed ? e("p", { className: "lsds_failed", role: "status" }, t("saveFailed")) : null,
						e("button", {
							type: "button",
							className: "lsds_discard",
							disabled: !state.dirty || state.saving,
							onClick: props.discard
						}, t("discard")),
						e("button", {
							type: "button",
							className: "lsds_save",
							disabled: blocked,
							onClick: props.save
						}, t(state.saving ? "saving" : "save"))))
				: null);
		}
		//#endregion

		//#region plugin face
		/** Required services (cordis fiber inject). */
		const inject = ["slots", "locale", "connection", "remote", "settingsScope"];
		/** Mount the LangSearch card into the plugin configuration tab. */
		function apply(ctx) {
			const { api } = ctx.get("connection");
			ctx.effect(() => ctx.locale.register(NS, { zh, en }), "langsearch-dsh: card dictionaries");
			const controller = new LangSearchCardController(ctx.settingsScope.bind({ namespace: LANGSEARCH_NS }), api);
			ctx.effect(() => ctx.remote.$on("credentials/updated", (ref) => {
				controller.refreshCredential(ref);
			}), "langsearch-dsh: credential invalidations");
			ctx.slots.inject("settings.plugin.item", function* () {
				yield ctx.slots.register({
					name: "settings.plugin.item",
					id: "langsearch",
					order: 30,
					locale: NS,
					inject: () => controller.inject()
				}, LangSearchCard);
			});
		}
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});
