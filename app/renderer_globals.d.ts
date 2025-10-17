declare namespace api {

	function IPCinvoke(channel: string, ...args: any[]): Promise<any>;;
	function IPCsend(channel: string, ...args: any[]): void;
	function on_i18n_ready(): Promise<any>;
	function check_for_login(): Promise<any>;

	namespace store {
		const set:(key: string, value: any) => Promise<void>;
		const get:(key: string) => Promise<any>;
		const onSync: (key: string, callback: (key, newValue) => void) => void;
	}

	function IR_minimizeApp(): void;
	function IR_closeApp(): void;
	function IR_maximizeAppToggle(): void;
	function IR_onMaximizeAppToggle(callback: (event: Electron.IpcRendererEvent, ...args: any[]) => void): void;

	function IR_GetAppVersion(): Promise<any>;
}

