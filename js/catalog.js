window.AE2Catalog = {
  "items": [
    { "id": "fluix-crystal", "name": "Fluix-Kristall" },
    { "id": "certus-quartz-crystal", "name": "Certus-Quarzkristall" },
    { "id": "logic-processor", "name": "Logik-Prozessor" },
    { "id": "calculation-processor", "name": "Rechen-Prozessor" },
    { "id": "engineering-processor", "name": "Ingenieurs-Prozessor" },
    { "id": "fluix-smart-cable", "name": "Fluix Smart Cable" },
    { "id": "me-controller", "name": "ME-Controller" },
    { "id": "energy-cell", "name": "Energie-Zelle" }
  ],
  "recipes": [
    {
      "id": "recipe-logic-processor",
      "name": "Logik-Prozessor",
      "outputItem": "logic-processor",
      "outputCount": 1,
      "ingredients": [
        { "item": "fluix-crystal", "count": 1 },
        { "item": "certus-quartz-crystal", "count": 1 }
      ]
    },
    {
      "id": "recipe-fluix-smart-cable",
      "name": "Fluix Smart Cable (4er Pack)",
      "outputItem": "fluix-smart-cable",
      "outputCount": 4,
      "ingredients": [
        { "item": "fluix-crystal", "count": 2 },
        { "item": "logic-processor", "count": 1 }
      ]
    }
  ],
  "devices": [],
  "channelDevices": [
    { "id": "me-terminal", "name": "ME Terminal / Monitor", "channelDemand": 1 },
    { "id": "me-interface", "name": "ME Interface", "channelDemand": 1 },
    { "id": "molecular-assembler", "name": "Molecular Assembler", "channelDemand": 1 },
    { "id": "crafting-cpu", "name": "Crafting CPU Cluster", "channelDemand": 1 }
  ],
  "channelSettings": {
    "cableTypes": [
      { "id": "me-cable", "name": "ME-Kabel (8 Kanäle)", "channels": 8 },
      { "id": "dense-cable", "name": "Dense-Kabel (32 Kanäle)", "channels": 32 }
    ],
    "p2pMultiplier": 32,
    "p2pInputChannelCost": 1,
    "p2pOutputChannelCost": 1
  },
  "storageOptions": [
    { "id": "cell-1k", "name": "1k ME-Speicherzelle", "itemCapacity": 1024, "fluidCapacity": 32768 },
    { "id": "cell-4k", "name": "4k ME-Speicherzelle", "itemCapacity": 4096, "fluidCapacity": 131072 },
    { "id": "cell-16k", "name": "16k ME-Speicherzelle", "itemCapacity": 16384, "fluidCapacity": 524288 },
    { "id": "cell-64k", "name": "64k ME-Speicherzelle", "itemCapacity": 65536, "fluidCapacity": 2097152 },
    { "id": "cell-256k", "name": "256k ME-Speicherzelle", "itemCapacity": 262144, "fluidCapacity": 8388608 }
  ],
  "machines": [
    { "id": "molecular-assembler-machine", "name": "Molecular Assembler", "outputPerMinute": 60 },
    { "id": "inscriber", "name": "Inscriber", "outputPerMinute": 20 },
    { "id": "charger", "name": "Charger", "outputPerMinute": 30 }
  ],
  "cpuStorageOptions": [
    { "id": "cpu-1k", "name": "1k Crafting-Speicher", "capacity": 1024 },
    { "id": "cpu-4k", "name": "4k Crafting-Speicher", "capacity": 4096 },
    { "id": "cpu-16k", "name": "16k Crafting-Speicher", "capacity": 16384 },
    { "id": "cpu-64k", "name": "64k Crafting-Speicher", "capacity": 65536 },
    { "id": "cpu-256k", "name": "256k Crafting-Speicher", "capacity": 262144 }
  ],
  "cpuSettings": {
    "baseParallelJobs": 1,
    "parallelJobsPerProcessor": 1
  },
  "energyDevices": [
    { "id": "me-controller-dev", "name": "ME-Controller (pro Seite)", "powerAE": 8 },
    { "id": "molecular-assembler-dev", "name": "Molecular Assembler", "powerAE": 20 },
    { "id": "inscriber-dev", "name": "Inscriber", "powerAE": 10 },
    { "id": "energy-cell-dev", "name": "Dense Energy Cell", "powerAE": 2 }
  ],
  "layoutComponents": [
    { "id": "network-node", "name": "Netzwerkknoten", "icon": "◉" },
    { "id": "cable-segment", "name": "Kabelsegment", "icon": "━" },
    { "id": "endpoint", "name": "Endgerät", "icon": "▣" },
    { "id": "p2p-link", "name": "P2P-Verbindung", "icon": "⇄" }
  ],
  "settings": {},
  "dataNote": "Konfiguriert für Minecraft NeoForge mit Applied Energistics 2 (Version 26.1.15-beta)."
};
