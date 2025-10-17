console.log('loading preload script');
import { contextBridge, ipcRenderer } from 'electron';

async function store_get(key: any) {
	if (key === 'authToken') return null;
	return await ipcRenderer.invoke('store-get', key);
}

async function store_set(key: any, value: any) {
	return await ipcRenderer.invoke('store-set', key, value);
}


contextBridge.exposeInMainWorld('api', {
	IPCinvoke: ipcRenderer.invoke,
	IPCsend: ipcRenderer.send,
	// log: log,
	/*
	returns: {username: string, role: string} | null
	*/
	on_i18n_ready: () => ipcRenderer.invoke('i18n'),
	// socket

	store: {
		set: store_set,
		get: store_get,
		onSync: (key: string, callback: (event: Electron.IpcRendererEvent, ...args: any[]) => void) => {
			ipcRenderer.send('store-sync-request', key); // subscribe to changes for the key
			ipcRenderer.on('store-sync', (_, changedKey, val) => changedKey === key && callback(val))
		},
	},


	IR_minimizeApp: () => ipcRenderer.send('minimize-app'),
	IR_closeApp: () => ipcRenderer.send('close-app'),
	IR_maximizeAppToggle: () => ipcRenderer.send('maximize-app-toggle'),
	IR_onMaximizeAppToggle: (callback: (event: Electron.IpcRendererEvent, ...args: any[]) => void) => ipcRenderer.on('maximize-app-changed', callback),

	IPC_onUncaughtException: (callback: (event: Electron.IpcRendererEvent, ...args: any[]) => void) => ipcRenderer.on('uncaughtException', callback),
	IPC_onUnhandledRejection: (callback: (event: Electron.IpcRendererEvent, ...args: any[]) => void) => ipcRenderer.on('unhandledRejection', callback),

	IR_GetAppVersion: () => ipcRenderer.invoke('get-app-version'),
});

console.log('preload script loaded');
