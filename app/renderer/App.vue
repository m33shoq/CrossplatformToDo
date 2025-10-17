<script setup lang="ts">
import log from 'electron-log/renderer'
import { ref, watch } from 'vue';

import WinButtons from '@/renderer/components/WinButtons.vue';
import Input from '@/renderer/components/Input.vue';
import Button from '@/renderer/components/Button.vue';

import TabContent from './components/TabContent.vue';

const appVersion = ref('x.x.x');
const appReleaseType = ref('unknown');
api.IR_GetAppVersion().then((versionInfo) => {
	log.info('App version:', versionInfo);
	appVersion.value = versionInfo.version;
	appReleaseType.value = versionInfo.releaseType;
});

const newToDo = ref('');
const todoList = ref([]);
watch(todoList, (newList) => {
	log.info('Saving todoList:', newList);
	api.store.set('todoList', [...newList]);
}, { deep: true });

api.store.get('todoList').then((storedList: string[]) => {
	if (Array.isArray(storedList)) {
		// Preserve reactivity by updating existing array
		todoList.value.length = 0;  // Clear existing
		todoList.value.push(...storedList);  // Add new items
	}
});

</script>

<template>
	<div class="dark m-0 p-0 text-base font-main flex flex-col h-screen
	dark:bg-dark1 dark:text-gray-50
	bg-light1 text-black ">
		<div class="m-0 flex items-center justify-between w-full p-0 drag">
			<div class="flex items-center gap-2">
				<h1 class="mx-2 font-bold text-3xl bg-gradient-to-r from-sky-600 via-blue-500 to-blue-600 text-transparent bg-clip-text animate-gradient">Crossplatform ToDo</h1>
			</div>

			<WinButtons class="w-22" />
		</div>
		<div class="flex-grow overflow-hidden">
			<TabContent>
				<Input
					:placeholder="'Enter something...'"
					class="w-full"
					v-model="newToDo"
				></Input>
				<Button
					:label="'Add To-Do'"
					class="m-1 w-full"
					@click="() => {
						if (newToDo.trim() !== '') {
							todoList.push(newToDo.trim());
							newToDo = '';
						}
					}"
				></Button>
				<ul class="m-2 p-2 max-h-96 overflow-y-auto">
					<li
						v-for="(item, index) in todoList"
						:key="index"
						class="p-2 my-1
						dark:bg-dark4
						bg-light4
						rounded-md
						flex justify-between
						items-center
						"
					>
						<span>{{ item }}</span>
						<Button
							:label="'Delete'"
							class="ml-4"
							@click="() => {
								todoList.splice(index, 1);
							}"
						></Button>
					</li>
				</ul>
			</TabContent>
		</div>
		<footer class="text-center p-1 bottom-0 flex justify-between w-full text-sm text-neutral-500 font-medium
		dark:bg-dark1
		bg-light1">

			<p>Crossplatform ToDo {{ appVersion }}-{{ appReleaseType }} by m33shoq</p>
		</footer>
	</div>
</template>

<style>

</style>
