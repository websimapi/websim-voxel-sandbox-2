import * as THREE from 'three';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { VoxelWorld } from './voxelWorld.js';
import { Player } from './player.js';
import { Inventory } from './inventory.js';
import { 
    gameSettings, fogSettings, loadGameSettings, saveGameSettings, 
    updateSettingsUI, updateKeybindButtonsDisplay, getKeyDisplayName,
    updateCameraFOV, applyCameraSensitivity, updateShadowSettings,
    updateFogForRenderDistance, updateFog, toggleFog, toggleFogType,
    updateChunkUpdateRate, resetSettings, resetKeybindings
} from './settings.js';
import * as mods from './mods.js';
import './pickaxes.js';
import { BlockBreaker } from './blockBreaking.js';
import { BlockPlacer } from './blockPlacing.js';
import { BlockParticleSystem } from './blockParticles.js';
import { 
    dayNightCycle, initDayNightCycle, updateDayNightCycle, 
    updateShadowPosition, updateSunPosition, updateStarsPosition
} from './dayNightCycle.js';
import { initMobileControls } from './mobile.js';

let scene, camera, renderer, controls;
let player, voxelWorld, inventory;
let clock = new THREE.Clock();
let frameCount = 0;
let lastFpsUpdate = 0;
let highlightBox;
let highlightBoxEdges;
let currentWorldName = null;
let directionalLight;
let voxelSun;
let ambientLight, hemisphereLight, backLight, sunTarget;
let particleSystem;
let dayCounter = null;
let daysPassed = 0;
let lastDayCheck = 0;
let mobileControls;

// Day/night cycle variables
let gameTime = 0;
let stars = [];
let moon;

// Pre-load sounds to reduce delay
const clickSound = new Audio('click.mp3');
clickSound.volume = 0.5;

let worldSettings = {
    isCreative: false,
    isSuperflat: false
};

async function init(worldData = null) {
    document.getElementById('menu-container').style.display = 'none';
    document.getElementById('game-container').style.display = 'block';
    document.getElementById('pause-menu').style.display = 'none';
    
    document.getElementById('inventory-screen').style.display = 'none';
    document.getElementById('crafting-table-screen').style.display = 'none';
    document.getElementById('furnace-screen').style.display = 'none';
    document.getElementById('chest-screen').style.display = 'none';
    
    // Remove the held item display if it exists
    const heldItemDisplay = document.getElementById('held-item-display');
    if (heldItemDisplay) {
        heldItemDisplay.style.display = 'none';
    }
    
    loadGameSettings();

    if (worldData && worldData.settings) {
        worldSettings = worldData.settings;
    }

    if (worldSettings.isCreative) {
        createFlyingIndicator();
    }

    scene = new THREE.Scene();
    
    // Initialize with day sky color but we'll update it based on time
    scene.background = new THREE.Color(0x9edfff);

    updateFogForRenderDistance(scene);

    if (gameSettings.fog) {
        if (fogSettings.fogType === 'linear') {
            scene.fog = new THREE.Fog(fogSettings.fogColor, fogSettings.linearFogNear, fogSettings.linearFogFar);
            scene.fog._baseFar = fogSettings.linearFogFar; 
        } else {
            scene.fog = new THREE.FogExp2(fogSettings.fogColor, fogSettings.expFogDensity);
            scene.fog._baseDensity = fogSettings.expFogDensity; 
        }
        
        function enhancedUpdateFog(scene, camera) {
            updateFog(scene, camera);
            
            if (scene && scene.fog && scene.fog.isFog) {
                scene.traverse(object => {
                    if (object.isMesh && object.position.y > fogSettings.skyHeightCutoff) {
                        if (!object._originalMaterial) {
                            object._originalMaterial = object.material;
                            object.material = object.material.clone();
                            object.material.fog = false;
                        }
                    } else if (object.isMesh && object._originalMaterial && object.position.y <= fogSettings.skyHeightCutoff) {
                        object.material = object._originalMaterial;
                        delete object._originalMaterial;
                    }
                });
            }
        }
        
        window.gameUpdateFog = enhancedUpdateFog;
    }

    camera = new THREE.PerspectiveCamera(gameSettings.fov, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(0, 30, 0);

    const canvas = document.getElementById('game-canvas');
    renderer = new THREE.WebGLRenderer({ 
        canvas, 
        antialias: true,
        shadowMap: {
            enabled: true
        }
    });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    
    renderer.shadowMap.enabled = gameSettings.shadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.85;
    
    setupLighting();
    
    const dayNightObjects = initDayNightCycle(scene);
    stars = dayNightObjects.stars;
    moon = dayNightObjects.moon;
    voxelSun = dayNightObjects.voxelSun;
    
    controls = new PointerLockControls(camera, document.body);
    
    // Make controls globally accessible for inventory screens
    window.controls = controls;
    
    applyCameraSensitivity(controls);

    inventory = new Inventory();

    if (worldData && worldData.inventory) {
        inventory.loadFromData(worldData.inventory);
    } else {
        inventory.loadInventory();
    }

    particleSystem = new BlockParticleSystem(scene);
    particleSystem.setCamera(camera);

    voxelWorld = new VoxelWorld(scene, worldData);
    voxelWorld.renderDistance = gameSettings.renderDistance;
    voxelWorld.isSuperflat = worldSettings.isSuperflat;

    updateChunkUpdateRate(voxelWorld);

    player = new Player(camera, controls, voxelWorld, inventory, gameSettings.keybindings);
    player.particleSystem = particleSystem;
    
    if (worldSettings.isCreative) {
        player.isCreative = true;
        player.canFly = true;
        
        if (inventory) {
            fillCreativeInventory();
        }
    }
    
    player.justSpawned = true;
    player._lastGroundedY = player.camera.position.y;
    player._wasGrounded = false;
    
    const originalUpdate = player.update.bind(player);
    player.update = function(deltaTime) {
        originalUpdate(deltaTime);
        
        if (this.grounded) {
            if (!this._wasGrounded) {
                if (!this.justSpawned) {
                    const fallDistance = this._lastGroundedY - this.camera.position.y;
                    
                    if (fallDistance > 3) {
                        const damage = Math.floor((fallDistance - 3) * 2);
                        if (damage > 0) {
                            this.takeDamage(damage);
                        }
                    }
                } else {
                    this.justSpawned = false;
                }
                
                this._lastGroundedY = this.camera.position.y;
            }
            this._wasGrounded = true;
        } else {
            this._wasGrounded = false;
        }
    };

    // Initialize mobile controls
    mobileControls = initMobileControls(player, camera, controls);

    setupEventListeners();

    let positionLoaded = false;
    if (worldData && worldData.player) {
        positionLoaded = player.loadFromData(worldData.player);
    } else {
        positionLoaded = player.loadPosition();
    }

    let centerChunkX = 0, centerChunkZ = 0;
    if (positionLoaded) {
        centerChunkX = Math.floor(camera.position.x / voxelWorld.chunkSize);
        centerChunkZ = Math.floor(camera.position.z / voxelWorld.chunkSize);
    }

    voxelWorld.generateWorld(centerChunkX, centerChunkZ);

    if (!positionLoaded) {
        const spawnPoint = findSpawnPoint(centerChunkX, centerChunkZ);
        camera.position.copy(spawnPoint);
    }

    createHighlightBox();

    updateShadowSettings(renderer, directionalLight);
    
    updateFogForRenderDistance(scene);
    if (window.gameUpdateFog) {
        window.gameUpdateFog(scene, camera);
    } else {
        updateFog(scene, camera);
    }

    // Setup day counter if needed
    if (worldData && worldData.settings && worldData.settings.showDays) {
        setupDayCounter();
    }
    setupAutosaveTimer();
    
    gameTime = worldData && worldData.gameTime !== undefined ? worldData.gameTime : 0;
    daysPassed = worldData && worldData.days !== undefined ? worldData.days : 0;
    lastDayCheck = gameTime;

    animate();

    window.addEventListener('beforeunload', saveGameState);
}

// ... rest of the code remains the same ...