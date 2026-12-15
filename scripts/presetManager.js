const presetsUrl = new URL("../presets/", import.meta.url);

async function fetchJson(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Could not load ${url}: HTTP ${response.status}`);
    }
    return response.json();
}

async function fetchText(url) {
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Could not load ${url}: HTTP ${response.status}`);
    }
    return response.text();
}

export default class PresetManager {

    constructor() {

        this.metadataPromise = null;

    }

    async getAll() {

        if (!this.metadataPromise) {
            this.metadataPromise = this.loadAll().catch(error => {
                this.metadataPromise = null;
                throw error;
            });
        }
        return this.metadataPromise;

    }

    async loadAll() {

        const ids = await fetchJson(new URL("index.json", presetsUrl));
        if (!Array.isArray(ids) || ids.some(id => typeof id !== "string" || !/^[a-z0-9-]+$/.test(id))) {
            throw new Error("presets/index.json must be an array of preset IDs");
        }

        const entries = await Promise.all(ids.map(async id => {
            const metadataUrl = new URL(`${id}/preset.json`, presetsUrl);
            const metadata = await fetchJson(metadataUrl);

            if (
                !metadata ||
                typeof metadata !== "object" ||
                Array.isArray(metadata) ||
                typeof metadata.title !== "string" ||
                typeof metadata.author !== "string" ||
                typeof metadata.description !== "string" ||
                (metadata.image !== undefined && typeof metadata.image !== "string")
            ) {
                throw new Error(`Invalid metadata for preset "${id}"`);
            }

            return [
                id,
                {
                    ...metadata,
                    imageUrl: metadata.image
                        ? new URL(metadata.image, metadataUrl).href
                        : null
                }
            ];
        }));

        return Object.fromEntries(entries);

    }

    async getAssembly(id) {

        const presets = await this.getAll();
        if (!Object.hasOwn(presets, id)) {
            throw new Error(`Preset "${id}" not found`);
        }

        const url = new URL(`${id}/program.asm`, presetsUrl);
        return fetchText(url);

    }

}