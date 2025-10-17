import dotenv from 'dotenv';
dotenv.config();

import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, protocol, shell } from 'electron';

import log from 'electron-log/main';

import path from 'path';
import { fileURLToPath } from "node:url";

import store from '@/main/store';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

log.transports.file.level = 'info';
log.initialize({ preload: true });

process.on("uncaughtException", (error) => {
  log.error("uncaughtException", error);
  mainWindow?.webContents.send('uncaughtException', error);
});

process.on("unhandledRejection", (error) => {
  log.error("unhandledRejection", error);
  mainWindow?.webContents.send('unhandledRejection', error);
});

let isQuiting = false;

const isDev = process.env.npm_lifecycle_event === 'app:dev' ? true : false;

const startupLoginItemSettings = app.getLoginItemSettings();
log.info('Login item settings at startup:', startupLoginItemSettings);
log.info('process.argv:', process.argv);


import taskBarIcon from '@/assets/taskbaricon.png';
import notificationIcon from '@/assets/icon.png';

let taskBarIconImage: Electron.NativeImage;
let notificationIconImage: Electron.NativeImage;

if (taskBarIcon.startsWith('data:')) {
	taskBarIconImage = nativeImage.createFromDataURL(taskBarIcon);
} else {
	const iconOnDisk = path.join(__dirname, taskBarIcon.replace(/^\//, ''));
	taskBarIconImage = nativeImage.createFromPath(iconOnDisk);
}

if (notificationIcon.startsWith('data:')) {
	notificationIconImage = nativeImage.createFromDataURL(notificationIcon);
} else {
	const iconOnDisk = path.join(__dirname, notificationIcon.replace(/^\//, ''));
	notificationIconImage = nativeImage.createFromPath(iconOnDisk);
}

const preload = path.join(__dirname, 'preload.mjs');
const html = path.join(__dirname,  'index.html');

protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { secure: true, standard: true } }]);

log.transports.file.level = 'info';

log.info('App starting...');

let mainWindow: BrowserWindow | null = null;
let tray: Tray | null = null;

async function startProcess() {
	if (!app.isReady() || mainWindow) return;
	createWindow();
}

function shouldAppClose(): boolean {
	return true;
}

async function createWindow() {
	const startMinimized = process.argv.includes('--hidden') && store.get('startMinimized');
	log.info('Creating window', { startMinimized });
	const windowSettings = store.get('windowSettings');
	mainWindow = new BrowserWindow({
		width: windowSettings?.width || 900,
		height: windowSettings?.height || 600,
		minWidth: 900,
		minHeight: 600,
		icon: taskBarIconImage,
		minimizable: true,
		resizable: true,
		fullscreenable: true,
		frame: false,
		backgroundColor: '#00000000',
		titleBarStyle: 'hidden',
		webPreferences: {
			preload: preload,
			nodeIntegration: true,
			contextIsolation: true,
			webSecurity: true,
			allowRunningInsecureContent: false,
		},
		show: true,
	});

	if (windowSettings?.maximized) {
		mainWindow?.maximize();
	}

	mainWindow?.webContents.setWindowOpenHandler(({ url }) => {
		if (url.startsWith('https:')) {
			void shell.openExternal(url);
		}
		return { action: 'deny' };
	});

	mainWindow?.once('ready-to-show', () => {
		log.info(`Ready to show. Start args: ${process.argv.join(' ')}`);

		// mainWindow?.webContents.openDevTools({ mode: "detach" });
	});

	mainWindow?.setMenu(null);

	if (isDev) {
		log.info('Running in development mode');
		mainWindow.loadURL('http://localhost:5173/');
		mainWindow.webContents.openDevTools({ mode: 'detach' }); // Open the DevTools.
	} else {
		log.info(`Loading File: ${html}`);
		mainWindow?.loadFile(html);
	}

	mainWindow?.on('closed', () => (mainWindow = null));

	tray = new Tray(taskBarIconImage);
	const contextMenu = Menu.buildFromTemplate([
		{ label: 'Show', click: () => mainWindow?.show() },
		{
			label: 'Quit',
			click: () => {
				isQuiting = true;
				if (shouldAppClose()) {
					app.quit();
				}
			},
		},
	]);
	tray?.setToolTip('Crossplatform To-Do');
	tray?.setContextMenu(contextMenu);
	tray?.setIgnoreDoubleClickEvents(true);

	tray?.on('right-click', () => tray?.popUpContextMenu(contextMenu));
	tray?.on('click', () => {
		if (mainWindow?.isVisible()) {
			mainWindow?.hide();

			if (process.platform === 'darwin') {
				app.dock.hide();
			}
		} else {
			mainWindow?.show();

			if (process.platform === 'darwin') {
				void app.dock.show();
			}
		}
	});

	mainWindow?.webContents.on('will-navigate', (event) => {
		event.preventDefault();
	});

	mainWindow?.on('show', () => {
		mainWindow?.setSkipTaskbar(false);
	});

	// @ts-ignore
	mainWindow?.on('minimize', (event: Electron.Event) => {
		mainWindow?.setSkipTaskbar(true);
		event.preventDefault();
		mainWindow?.hide();
	});

	// @ts-ignore
	mainWindow?.on('unmaximize', (event: Electron.Event) => {
		mainWindow?.webContents.send('maximize-app-changed', false);

		const windowSettings = store.get('windowSettings');
		windowSettings.maximized = false;
		store.set('windowSettings', windowSettings);
	});

	// @ts-ignore
	mainWindow?.on('maximize', (event: Electron.Event) => {
		mainWindow?.webContents.send('maximize-app-changed', true);
		const windowSettings = store.get('windowSettings');
		windowSettings.maximized = true;
		store.set('windowSettings', windowSettings);
	});

	mainWindow?.on('resized', () => {
		if (!mainWindow) return;
		const { width, height } = mainWindow.getBounds();
		store.set('windowSettings', { width, height, maximized: mainWindow.isMaximized() });
	});

	mainWindow?.on('close', async (event: Electron.Event) => {
		if (!isQuiting) {
			event.preventDefault();
			mainWindow?.hide();
			return;
		}

		if (!shouldAppClose()) {
			event.preventDefault();
		}
	});
}

if (!app.requestSingleInstanceLock()) {
	log.info('Second instance detected, quitting');
	app.quit();
} else {
	app.on('second-instance', (event, argv) => {
		log.info('Second instance started');
		// Someone tried to run a second instance, focus our window instead
		if (mainWindow) {
			if (!mainWindow?.isVisible()) {
				log.info('Second instance, forcing show of first window');
				mainWindow?.show();
			}
			mainWindow?.focus();
		}
	});

	app.whenReady().then(() => {
		log.info('App is ready');
		startProcess();
	});
}

app.on('window-all-closed', () => {
	if (process.platform !== 'darwin') {
		app.quit();
	}
});

app.on('activate', () => {
	if (mainWindow === null) {
		createWindow();

		if (process.platform === 'darwin') {
			void app.dock.show();
		}
	}
});

// important for notifications on Windows
app.setAppUserModelId('com.crossplatform-todo.app');
app.setAsDefaultProtocolClient('crossplatform-todo');

// Protocol handler for macOS
app.on('open-url', (event, url) => {
	event.preventDefault();
});

// Ctrl+Shift+I to open devTools, Ctrl+Shift+R to reload
app.on('web-contents-created', (webContentsCreatedEvent, webContents) => {
	webContents.on('before-input-event', (beforeInputEvent, input) => {
		const { code, alt, control, shift, meta } = input;

		// Shortcut: toggle devTools
		if (shift && control && !alt && !meta && code === 'KeyI') {
			mainWindow?.webContents.openDevTools({ mode: 'detach' });
		}

	});
});


ipcMain.handle('store-set', async (event, key, value) => store.set(key, value));
ipcMain.handle('store-get', async (event, key) => store.get(key));
ipcMain.on('store-sync-request', (event, key) => {
	store.onDidChange(key, (newValue) => {
		log.debug(`Main: Store value changed for key "${key}":`, newValue);
		mainWindow?.webContents.send('store-sync', key, newValue);
	});
});

ipcMain.handle('get-app-version', () => {
	return {
		version: app.getVersion(),
		releaseType: app.isPackaged ? 'release' : 'development',
	};
});


ipcMain.on('minimize-app', (event) => {
	mainWindow?.minimize();
});

ipcMain.on('close-app', (event) => {
	mainWindow?.close();
});

ipcMain.on('maximize-app-toggle', (event) => {
	if (!mainWindow) return;

	if (mainWindow.isMaximized()) {
		mainWindow.unmaximize();
	} else {
		mainWindow.maximize();
	}
});
