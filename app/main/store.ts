import Store from "electron-store";

interface StoreSchema {
  todoList: string[];
  windowSettings: {
	width: number;
	height: number;
	maximized: boolean;
  };
}

const store = new Store<StoreSchema>({
  defaults: {
	todoList: [],
	windowSettings: {
		width: 900,
		height: 600,
		maximized: false,
	},
  },
});

export default store;
