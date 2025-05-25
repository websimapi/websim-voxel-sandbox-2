export class MobileControls {
    constructor(player, camera, controls) {
        this.player = player;
        this.camera = camera;
        this.controls = controls;
        this.isMobile = this.detectMobile();
        this.isEnabled = false;
        
        this.touchStartPos = { x: 0, y: 0 };
        this.movementJoystick = null;
        this.lookSensitivity = 0.002;
        this.movementSpeed = 5;
        
        this.activeKeys = new Set();
        
        if (this.isMobile) {
            this.init();
        }
    }
    
    detectMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
               ('ontouchstart' in window) ||
               (navigator.maxTouchPoints > 0);
    }
    
    init() {
        this.createMobileUI();
        this.setupTouchControls();
        this.setupMobileStyles();
        this.enable();
    }
    
    createMobileUI() {
        // Create mobile control container
        const mobileControls = document.createElement('div');
        mobileControls.id = 'mobile-controls';
        mobileControls.className = 'mobile-controls';
        
        // Movement joystick
        const movementJoystick = document.createElement('div');
        movementJoystick.id = 'movement-joystick';
        movementJoystick.className = 'mobile-joystick';
        movementJoystick.innerHTML = `
            <div class="joystick-outer">
                <div class="joystick-inner"></div>
            </div>
        `;
        
        // Action buttons
        const actionButtons = document.createElement('div');
        actionButtons.id = 'action-buttons';
        actionButtons.className = 'action-buttons';
        actionButtons.innerHTML = `
            <button class="mobile-btn jump-btn" data-action="jump">Jump</button>
            <button class="mobile-btn break-btn" data-action="break">Break</button>
            <button class="mobile-btn place-btn" data-action="place">Place</button>
            <button class="mobile-btn inventory-btn" data-action="inventory">Inv</button>
        `;
        
        // Look area (covers most of the screen)
        const lookArea = document.createElement('div');
        lookArea.id = 'look-area';
        lookArea.className = 'look-area';
        
        mobileControls.appendChild(lookArea);
        mobileControls.appendChild(movementJoystick);
        mobileControls.appendChild(actionButtons);
        
        this.movementJoystick = movementJoystick;
        this.lookArea = lookArea;
        this.actionButtons = actionButtons;
    }
    
    setupMobileStyles() {
        const style = document.createElement('style');
        style.textContent = `
            .mobile-controls {
                position: fixed;
                top: 0;
                left: 0;
                width: 100vw;
                height: 100vh;
                pointer-events: none;
                z-index: 1000;
                display: none;
            }
            
            .mobile-controls.active {
                display: block;
            }
            
            .look-area {
                position: absolute;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                pointer-events: auto;
                background: transparent;
            }
            
            .mobile-joystick {
                position: absolute;
                bottom: 80px;
                left: 50px;
                width: 120px;
                height: 120px;
                pointer-events: auto;
            }
            
            .joystick-outer {
                width: 100%;
                height: 100%;
                border-radius: 50%;
                background: rgba(255, 255, 255, 0.3);
                border: 3px solid rgba(255, 255, 255, 0.5);
                position: relative;
                box-shadow: 0 0 10px rgba(0, 0, 0, 0.3);
            }
            
            .joystick-inner {
                width: 40px;
                height: 40px;
                border-radius: 50%;
                background: rgba(255, 255, 255, 0.8);
                border: 2px solid rgba(255, 255, 255, 1);
                position: absolute;
                top: 50%;
                left: 50%;
                transform: translate(-50%, -50%);
                transition: all 0.1s ease;
                box-shadow: 0 2px 5px rgba(0, 0, 0, 0.3);
            }
            
            .action-buttons {
                position: absolute;
                bottom: 60px;
                right: 50px;
                display: grid;
                grid-template-columns: 1fr 1fr;
                gap: 15px;
                pointer-events: auto;
            }
            
            .mobile-btn {
                width: 60px;
                height: 60px;
                border-radius: 50%;
                border: 2px solid rgba(255, 255, 255, 0.5);
                background: rgba(255, 255, 255, 0.3);
                color: white;
                font-family: 'Minecraft', Arial, sans-serif;
                font-size: 10px;
                font-weight: bold;
                text-shadow: 1px 1px 2px rgba(0, 0, 0, 0.7);
                box-shadow: 0 3px 8px rgba(0, 0, 0, 0.3);
                touch-action: manipulation;
                user-select: none;
                transition: all 0.1s ease;
            }
            
            .mobile-btn:active {
                background: rgba(255, 255, 255, 0.5);
                transform: scale(0.95);
                box-shadow: 0 1px 3px rgba(0, 0, 0, 0.3);
            }
            
            .mobile-btn.pressed {
                background: rgba(100, 200, 100, 0.6);
                border-color: rgba(100, 200, 100, 0.8);
            }
            
            /* Hide mobile controls on desktop */
            @media (min-width: 768px) and (pointer: fine) {
                .mobile-controls {
                    display: none !important;
                }
            }
            
            /* Adjust UI scaling for mobile */
            @media (max-width: 768px) {
                :root {
                    --ui-scale: 0.8;
                }
                
                #hotbar {
                    bottom: 120px;
                }
                
                #crosshair {
                    font-size: 20px;
                }
                
                .pause-container {
                    width: 95%;
                    padding: 20px;
                }
                
                .inventory-container {
                    transform: scale(0.8);
                }
            }
        `;
        document.head.appendChild(style);
    }
    
    setupTouchControls() {
        // Movement joystick
        this.setupJoystick();
        
        // Look controls (camera movement)
        this.setupLookControls();
        
        // Action buttons
        this.setupActionButtons();
        
        // Prevent default touch behaviors
        document.addEventListener('touchmove', (e) => {
            if (this.isEnabled) {
                e.preventDefault();
            }
        }, { passive: false });
        
        document.addEventListener('touchstart', (e) => {
            if (this.isEnabled && e.target.closest('.mobile-controls')) {
                e.preventDefault();
            }
        }, { passive: false });
        
        document.addEventListener('touchend', (e) => {
            if (this.isEnabled) {
                e.preventDefault();
            }
        }, { passive: false });
        
        document.addEventListener('touchcancel', (e) => {
            if (this.isEnabled) {
                e.preventDefault();
            }
        }, { passive: false });
    }
    
    setupJoystick() {
        const joystick = this.movementJoystick;
        const outer = joystick.querySelector('.joystick-outer');
        const inner = joystick.querySelector('.joystick-inner');
        
        let isDragging = false;
        let startPos = { x: 0, y: 0 };
        
        const handleStart = (e) => {
            isDragging = true;
            const touch = e.touches ? e.touches[0] : e;
            const rect = outer.getBoundingClientRect();
            startPos = {
                x: rect.left + rect.width / 2,
                y: rect.top + rect.height / 2
            };
            e.preventDefault();
        };
        
        const handleMove = (e) => {
            if (!isDragging) return;
            
            const touch = e.touches ? e.touches[0] : e;
            const deltaX = touch.clientX - startPos.x;
            const deltaY = touch.clientY - startPos.y;
            
            const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
            const maxDistance = 35;
            
            let x = deltaX;
            let y = deltaY;
            
            if (distance > maxDistance) {
                x = (deltaX / distance) * maxDistance;
                y = (deltaY / distance) * maxDistance;
            }
            
            inner.style.transform = `translate(${x}px, ${y}px)`;
            
            // Update movement
            const normalizedX = x / maxDistance;
            const normalizedY = y / maxDistance;
            
            this.updateMovement(normalizedX, normalizedY);
            e.preventDefault();
        };
        
        const handleEnd = (e) => {
            isDragging = false;
            inner.style.transform = 'translate(0px, 0px)';
            this.stopMovement();
            e.preventDefault();
        };
        
        outer.addEventListener('touchstart', handleStart);
        outer.addEventListener('touchmove', handleMove);
        outer.addEventListener('touchend', handleEnd);
        outer.addEventListener('touchcancel', handleEnd);
        
        // Mouse events for testing on desktop
        outer.addEventListener('mousedown', handleStart);
        document.addEventListener('mousemove', handleMove);
        document.addEventListener('mouseup', handleEnd);
    }
    
    setupLookControls() {
        const lookArea = this.lookArea;
        let lastTouch = { x: 0, y: 0 };
        let isLooking = false;
        
        const handleLookStart = (e) => {
            if (e.target.closest('.mobile-joystick') || e.target.closest('.action-buttons')) {
                return;
            }
            
            isLooking = true;
            const touch = e.touches ? e.touches[0] : e;
            lastTouch = { x: touch.clientX, y: touch.clientY };
            e.preventDefault();
        };
        
        const handleLookMove = (e) => {
            if (!isLooking) return;
            
            const touch = e.touches ? e.touches[0] : e;
            const deltaX = touch.clientX - lastTouch.x;
            const deltaY = touch.clientY - lastTouch.y;
            
            // Update camera rotation
            if (this.controls && this.controls.isLocked) {
                this.controls.yawObject.rotation.y -= deltaX * this.lookSensitivity;
                this.controls.pitchObject.rotation.x -= deltaY * this.lookSensitivity;
                
                this.controls.pitchObject.rotation.x = Math.max(
                    -Math.PI / 2, 
                    Math.min(Math.PI / 2, this.controls.pitchObject.rotation.x)
                );
            }
            
            lastTouch = { x: touch.clientX, y: touch.clientY };
            e.preventDefault();
        };
        
        const handleLookEnd = (e) => {
            isLooking = false;
            e.preventDefault();
        };
        
        lookArea.addEventListener('touchstart', handleLookStart);
        lookArea.addEventListener('touchmove', handleLookMove);
        lookArea.addEventListener('touchend', handleLookEnd);
        lookArea.addEventListener('touchcancel', handleLookEnd);
    }
    
    setupActionButtons() {
        const buttons = this.actionButtons.querySelectorAll('.mobile-btn');
        
        buttons.forEach(button => {
            const action = button.getAttribute('data-action');
            
            button.addEventListener('touchstart', (e) => {
                e.preventDefault();
                button.classList.add('pressed');
                this.handleActionStart(action);
            });
            
            button.addEventListener('touchend', (e) => {
                e.preventDefault();
                button.classList.remove('pressed');
                this.handleActionEnd(action);
            });
            
            button.addEventListener('touchcancel', (e) => {
                e.preventDefault();
                button.classList.remove('pressed');
                this.handleActionEnd(action);
            });
        });
    }
    
    updateMovement(x, y) {
        // Clear all movement keys first
        this.activeKeys.clear();
        
        const threshold = 0.3;
        
        if (Math.abs(x) > threshold) {
            if (x > 0) this.activeKeys.add('right');
            else this.activeKeys.add('left');
        }
        
        if (Math.abs(y) > threshold) {
            if (y > 0) this.activeKeys.add('backward');
            else this.activeKeys.add('forward');
        }
        
        // Update player movement
        if (this.player && this.player.keys) {
            this.player.keys.forward = this.activeKeys.has('forward');
            this.player.keys.backward = this.activeKeys.has('backward');
            this.player.keys.left = this.activeKeys.has('left');
            this.player.keys.right = this.activeKeys.has('right');
        }
    }
    
    stopMovement() {
        this.activeKeys.clear();
        
        if (this.player && this.player.keys) {
            this.player.keys.forward = false;
            this.player.keys.backward = false;
            this.player.keys.left = false;
            this.player.keys.right = false;
        }
    }
    
    handleActionStart(action) {
        switch (action) {
            case 'jump':
                if (this.player && this.player.keys) {
                    this.player.keys.jump = true;
                }
                break;
            case 'break':
                // Simulate mouse down for breaking
                const breakEvent = new MouseEvent('mousedown', {
                    button: 0,
                    bubbles: true
                });
                document.dispatchEvent(breakEvent);
                break;
            case 'place':
                // Simulate right click for placing
                const placeEvent = new MouseEvent('mousedown', {
                    button: 2,
                    bubbles: true
                });
                document.dispatchEvent(placeEvent);
                break;
            case 'inventory':
                // Toggle inventory
                if (this.player && this.player.inventory) {
                    this.player.inventory.toggleInventory();
                }
                break;
        }
    }
    
    handleActionEnd(action) {
        switch (action) {
            case 'jump':
                if (this.player && this.player.keys) {
                    this.player.keys.jump = false;
                }
                break;
            case 'break':
                const breakEndEvent = new MouseEvent('mouseup', {
                    button: 0,
                    bubbles: true
                });
                document.dispatchEvent(breakEndEvent);
                break;
            case 'place':
                const placeEndEvent = new MouseEvent('mouseup', {
                    button: 2,
                    bubbles: true
                });
                document.dispatchEvent(placeEndEvent);
                break;
        }
    }
    
    enable() {
        if (!this.isMobile) return;
        
        this.isEnabled = true;
        const mobileControls = document.getElementById('mobile-controls');
        if (mobileControls) {
            mobileControls.classList.add('active');
        }
        
        // Auto-lock controls for mobile
        if (this.controls && !this.controls.isLocked) {
            setTimeout(() => {
                try {
                    this.controls.lock();
                } catch (e) {
                    console.log('Could not auto-lock controls on mobile');
                }
            }, 1000);
        }
    }
    
    disable() {
        this.isEnabled = false;
        const mobileControls = document.getElementById('mobile-controls');
        if (mobileControls) {
            mobileControls.classList.remove('active');
        }
        
        this.stopMovement();
    }
    
    updateSettings(settings) {
        if (settings.lookSensitivity) {
            this.lookSensitivity = settings.lookSensitivity;
        }
    }
}

// Auto-initialize mobile controls when the game starts
export function initMobileControls(player, camera, controls) {
    return new MobileControls(player, camera, controls);
}
```

```javascript
import * as THREE from 'three';
import { SimplexNoise } from './utils.js';
import { getBlockCategory, BLOCK_CATEGORIES } from './pickaxes.js';

export const BLOCK_CATEGORIES = {
    rock: ['stone', 'cobble', 'smoothstone', 'sandstone', 'sand', 'sandstone', 'cacti'],
    wood: ['plank', 'birchplank', 'wood', 'birchwood', 'craftingtable', 'oakslab', 'birchslab', 'chest'],
    simple: ['dirt', 'grass', 'leaves', 'birchleaves', 'glass', 'newglass'],
    instant: ['leaves', 'birchleaves', 'glass', 'newglass']
};

export function getBlockCategory(blockType) {
    for (const [category, blocks] of Object.entries(BLOCK_CATEGORIES)) {
        if (blocks.includes(blockType)) {
            return category;
        }
    }
    return 'simple';
}
```

```javascript
import * as THREE from 'three';
import { SimplexNoise } from './utils.js';

export class VoxelWorld {
    constructor(scene, voxelWorldData = null) {
        this.scene = scene;
        this.chunkSize = 16;
        this.blockSize = 1;
        this.chunks = new Map();
        this.textureLoader = new THREE.TextureLoader();
        this.materials = this.createMaterials();
        this.raycaster = new THREE.Raycaster();
        this.worldData = voxelWorldData;
        this.renderDistance = 6;
        this.visibleChunks = new Set();
        this.chunkUpdateNeeded = true;
        this.isProcessingRebuilds = false;
        this.rebuildQueue = [];
        this.maxRebuildsPerFrame = 2;
        this.door = new Door();
        this.slabTypes = ['oakslab', 'birchslab'];
        this.hutLocations = new Set();
        this.chests = new Map();
        this.crops = new Map();

        if (voxelWorldData && voxelWorldData.chunks) {
            for (const [chunkKey, chunkData] of Object.entries(voxelWorldData.chunks)) {
                this.dirtyChunks.add(chunkKey);
            }
        }
        
        if (voxelWorldData && voxelWorldData.chests) {
            for (const [chestKey, chestData] of Object.entries(voxelWorldData.chests)) {
                this.chests.set(chestKey, chestData);
            }
        }
        
        if (voxelWorldData && voxelWorldData.crops) {
            for (const [cropKey, cropData] of Object.entries(voxelWorldData.crops)) {
                this.crops.set(cropKey, cropData);
            }
        }
        
        const worldSeed = voxelWorldData?.seed || Math.floor(Math.random() * 1000000);
        this.worldSeed = worldSeed;
        this.noise = new SimplexNoise(this.worldSeed);
        this.biomeNoise = new SimplexNoise(this.worldSeed + 10000);
        this.treeNoise = new SimplexNoise(this.worldSeed + 20000);
        this.cactusNoise = new SimplexNoise(this.worldSeed + 25000);
        this.treeTypeNoise = new SimplexNoise(this.worldSeed + 27000);
        this.structureNoise = new SimplexNoise(this.worldSeed + 90000); 
        this.caveNoise = new SimplexNoise(this.worldSeed + 30000);
        this.caveNoise2 = new SimplexNoise(this.worldSeed + 40000);
        this.grassNoise = new SimplexNoise(this.worldSeed + 50000);
        this.snowNoise = new SimplexNoise(this.worldSeed + 70000);
        this.snowBlockNoise = new SimplexNoise(this.worldSeed + 80000);
        
        if (voxelWorldData && voxelWorldData.superflatLayers) {
            import('./superflat.js').then(module => {
                module.setSuperflatLayers(voxelWorldData.superflatLayers);
            });
        }

        this.biomes = {
            flatlands: {
                name: "Flatlands", baseHeight: 10, heightVariation: 1.5, hilliness: 0.5,
                detailScale: 0.3, treeDensity: 0.15, grassDensity: 0.1, topBlock: 'grass',
                underBlock: 'dirt', deepBlock: 'stone', colorIntensity: 1.3, hutChance: 0.000325
            },
            hills: {
                name: "Hills", baseHeight: 18, heightVariation: 18, hilliness: 7,
                detailScale: 0.7, treeDensity: 0.08, plateauThreshold: 0.82, grassDensity: 0.05,
                topBlock: 'grass', underBlock: 'dirt', deepBlock: 'stone', colorIntensity: 1.25
            },
            desert: {
                name: "Desert", baseHeight: 9, heightVariation: 2, hilliness: 0.4,
                detailScale: 0.2, cactusDensity: 0.05, topBlock: 'sand',
                underBlock: 'sand', deepBlock: 'sandstone', colorIntensity: 1.4
            },
            multiforest: {
                name: "Multi-forest", baseHeight: 12, heightVariation: 2, hilliness: 0.7,
                detailScale: 0.4, treeDensity: 0.49, birchTreeRatio: 0.5, grassDensity: 0.2,
                topBlock: 'grass', underBlock: 'dirt', deepBlock: 'stone', colorIntensity: 1.35
            },
            mountains: {
                name: "Mountains", baseHeight: 28, heightVariation: 40, hilliness: 12,
                detailScale: 0.9, treeDensity: 0.1, grassDensity: 0.05, snowHeight: 35,
                snowVariation: 5, snowBlockThreshold: 40, snowBlockVariation: 8,
                topBlock: 'grass', underBlock: 'dirt', deepBlock: 'stone', colorIntensity: 1.2
            }
        };
    }

    createMaterials() {
        const textures = {};
        const textureNames = [
            'dirt', 'grassTop', 'grassSide', 'stone', 'smoothstone', 'logSide', 'logTopBottom',
            'leaves', 'plank', 'craftingTableSide', 'craftingTableTop', 'oakdoor', 'oakdoorSide',
            'birchdoor', 'birchdoorSide', 'grass_plant', 'bedrock', 'sand', 'sandstone', 'cacti',
            'cobble', 'birchLogSide', 'birchLogTopBottom', 'birchLeaves', 'birchplank', 'snowGrassTop',
            'snowGrassSide', 'snow', 'furnaceFront', 'furnaceSide', 'furnaceTopBottom', 'glass', 'newglass',
            'oakSlab', 'birchSlab', 'chestFront', 'chestSide', 'chestTopBottom', 'farmland',
            'seeds', 'wheatstage1', 'wheatstage2', 'wheatstage3', 'wheatfinished', 'haybaleSide', 'haybaleTopBottom'
        ];
        
        const fileMap = {
            'grassTop': 'grass_top.png', 'grassSide': 'grass_side.png', 'logSide': 'logside.png',
            'logTopBottom': 'logtopbottom.png', 'craftingTableSide': 'CFSIDE.png',
            'craftingTableTop': 'cftopbottom.png', 'oakdoor': 'door.png',
            'oakdoorSide': 'oakdoorside.png', 'birchdoor': 'birchdoor.png',
            'birchdoorSide': 'birchdoorside.png', 'grass_plant': 'grass.png',
            'bedrock': 'bedrock.png', 'sand': 'sand.png', 'sandstone': 'sandstone.png',
            'cacti': 'cacti.png', 'cobble': 'cobbles.png', 'birchlogside.png': 'birchlogside.png',
            'birchlogtopbottom.png': 'birchlogtopbottom.png', 'birchleaves.png': 'birchleaves.png',
            'birchplank.png': 'birchplank.png', 'snowGrassTop': 'grasssnowtop.png',
            'snowGrassSide': 'snowgrassside.png', 'snow.png': 'snow.png',
            'furnaceFront': 'furnaceunlit.png', 'furnaceSide': 'furnaceside.png',
            'furnaceTopBottom': 'furnacetopbottom.png', 'glass.png': 'glass.png',
            'newglass.png': 'newglass.png', 'oakSlab': 'plank.png', 'birchSlab': 'birchplank.png',
            'chestFront': 'chestfront.png', 'chestSide': 'chestside.png',
            'chestTopBottom': 'chesttopbottom.png', 'farmland.png': 'farmland.png',
            'seeds.png': 'seeds.png', 'wheatstage1.png': 'wheatstage1.png',
            'wheatstage2.png': 'wheatstage2.png', 'wheatstage3.png': 'wheatstage3.png',
            'wheatfinished.png': 'wheatfinished.png', 'haybaleSide': 'haybaleside.png',
            'haybaleTopBottom.png': 'haybaletopbottom.png'
        };

        const materials = {};
        const setupMaterial = (name, textureName, props = {}) => {
            materials[name] = new THREE.MeshLambertMaterial({ 
                map: textures[textureName], 
                ...props
            });
            materials[name].shadowSide = THREE.FrontSide;
        };

        setupMaterial('dirt', 'dirt', { color: 0xc69d71, reflectivity: 0.08, aoMapIntensity: 0.4 });
        setupMaterial('stone', 'stone', { color: 0x9a9a9a, reflectivity: 0.12, aoMapIntensity: 0.5 });
        setupMaterial('smoothstone', 'smoothstone', { color: 0x929292, reflectivity: 0.15, aoMapIntensity: 0.4 });
        setupMaterial('leaves', 'leaves', { transparent: true, alphaTest: 0.5, color: 0x47c52a, emissive: 0x183a0e, emissiveIntensity: 0.07, aoMapIntensity: 0.15 });
        setupMaterial('logSide', 'logSide', { color: 0xc68242, emissive: 0x3a2815, emissiveIntensity: 0.035, aoMapIntensity: 0.3 });
        setupMaterial('logTopBottom', 'logTopBottom', { color: 0xd99a56, emissive: 0x3a2815, emissiveIntensity: 0.035, aoMapIntensity: 0.3 });
        setupMaterial('grassTop', 'grassTop', { color: 0x5ac546, emissive: 0x0a3a05, emissiveIntensity: 0.035, aoMapIntensity: 0.25 });
        setupMaterial('grassSide', 'grassSide', { color: 0x7cc054, aoMapIntensity: 0.3 });
        setupMaterial('grassBottom', 'dirt', { color: 0xd6a877, reflectivity: 0.15, aoMapIntensity: 0.5 });
        setupMaterial('plank', 'plank', { color: 0xc99e55, aoMapIntensity: 0.4 });
        setupMaterial('craftingTableSide', 'craftingTableSide', { color: 0xd6a65a, aoMapIntensity: 0.4 });
        setupMaterial('craftingTableTop', 'craftingTableTop', { color: 0xdaae65, aoMapIntensity: 0.3 });
        setupMaterial('oakdoor', 'oakdoor', { 
            color: 0xaf804c, 
            aoMapIntensity: 0.5, 
            transparent: true, 
            alphaTest: 0.1, 
            side: THREE.DoubleSide 
        });
        setupMaterial('oakdoorSide', 'oakdoorSide', { color: 0xaf804c, aoMapIntensity: 0.5, side: THREE.DoubleSide });
        setupMaterial('birchdoor', 'birchdoor', { 
            color: 0xe3d7b4, 
            aoMapIntensity: 0.5, 
            transparent: true, 
            alphaTest: 0.1, 
            side: THREE.DoubleSide 
        });
        setupMaterial('birchdoorSide', 'birchdoorSide', { color: 0xe3d7b4, aoMapIntensity: 0.5, side: THREE.DoubleSide });
        setupMaterial('grass_plant', 'grass_plant', { transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, color: 0x6fb542, emissive: 0x183a0e, emissiveIntensity: 0.025 });
        setupMaterial('bedrock', 'bedrock', { color: 0x606060, reflectivity: 0.05, aoMapIntensity: 0.6 });
        setupMaterial('sand', 'sand', { color: 0xffeeb0, reflectivity: 0.12, aoMapIntensity: 0.25 });
        setupMaterial('sandstone', 'sandstone', { color: 0xead9a3, reflectivity: 0.15, aoMapIntensity: 0.4 });
        setupMaterial('cacti', 'cacti', { color: 0x66bb44, emissive: 0x0a3a05, emissiveIntensity: 0.035, aoMapIntensity: 0.3 });
        setupMaterial('cobble', 'cobbles.png', { color: 0x8a8a8a, reflectivity: 0.15, aoMapIntensity: 0.5 });
        setupMaterial('birchlogside', 'birchlogside.png', { color: 0xf5f5e8, emissive: 0x333322, emissiveIntensity: 0.035, aoMapIntensity: 0.2 });
        setupMaterial('birchlogtopbottom.png', 'birchlogtopbottom.png', { color: 0xedd0e8, emissive: 0x293a0a, emissiveIntensity: 0.035, aoMapIntensity: 0.2 });
        setupMaterial('birchleaves.png', 'birchleaves.png', { transparent: true, alphaTest: 0.5, color: 0xd1e367, emissive: 0x293a0a, emissiveIntensity: 0.07, aoMapIntensity: 0.2 });
        setupMaterial('birchplank.png', 'birchplank.png', { color: 0xeae4c0, aoMapIntensity: 0.3 });
        setupMaterial('snowGrassTop', 'snowGrassTop', { color: 0xffffff, reflectivity: 0.35, aoMapIntensity: 0.15 });
        setupMaterial('snowGrassSide', 'snowGrassSide', { color: 0xf8f8ff, reflectivity: 0.25, aoMapIntensity: 0.25 });
        setupMaterial('snow.png', 'snow.png', { color: 0xffffff, reflectivity: 0.4, aoMapIntensity: 0.15 });
        setupMaterial('furnaceFront', 'furnaceFront', { color: 0x8a8a8a, reflectivity: 0.1, aoMapIntensity: 0.5 });
        setupMaterial('furnaceSide', 'furnaceSide', { color: 0x8a8a8a, reflectivity: 0.1, aoMapIntensity: 0.5 });
        setupMaterial('furnaceTopBottom', 'furnaceTopBottom', { color: 0x8a8a8a, reflectivity: 0.1, aoMapIntensity: 0.5 });
        setupMaterial('glass.png', 'glass.png', { transparent: true, alphaTest: 0.5, color: 0xeeffff, reflectivity: 0.4, aoMapIntensity: 0.2 });
        setupMaterial('newglass.png', 'newglass.png', { transparent: true, alphaTest: 0.5, color: 0xeeffff, reflectivity: 0.4, aoMapIntensity: 0.2 });
        setupMaterial('oakSlab', 'oakSlab', { color: 0xc99e55, aoMapIntensity: 0.4 });
        setupMaterial('birchSlab', 'birchSlab', { color: 0xeae4c0, aoMapIntensity: 0.3 });
        setupMaterial('chestFront', 'chestfront.png', { color: 0xb7834c, aoMapIntensity: 0.4 });
        setupMaterial('chestSide', 'chestside.png', { color: 0xb7834c, aoMapIntensity: 0.4 });
        setupMaterial('chestTopBottom', 'chesttopbottom.png', { color: 0xb7834c, aoMapIntensity: 0.4 });
        setupMaterial('farmland.png', 'farmland.png', { color: 0xa86f32, reflectivity: 0.08, aoMapIntensity: 0.4 });
        setupMaterial('seeds.png', 'seeds.png', { 
            transparent: true, 
            alphaTest: 0.5, 
            side: THREE.DoubleSide, 
            color: 0x95c447, 
            emissive: 0x183a0e, 
            emissiveIntensity: 0.025 
        });
        setupMaterial('wheatstage1.png', 'wheatstage1.png', { 
            transparent: true, 
            alphaTest: 0.5, 
            side: THREE.DoubleSide, 
            color: 0xFFFFFF, 
            emissive: 0x183a0e, 
            emissiveIntensity: 0.025 
        });
        setupMaterial('wheatstage2.png', 'wheatstage2.png', { 
            transparent: true, 
            alphaTest: 0.5, 
            side: THREE.DoubleSide, 
            color: 0xFFFFFF, 
            emissive: 0x183a0e, 
            emissiveIntensity: 0.025 
        });
        setupMaterial('wheatstage3.png', 'wheatstage3.png', { 
            transparent: true, 
            alphaTest: 0.5, 
            side: THREE.DoubleSide, 
            color: 0xFFFFFF, 
            emissive: 0x183a0e, 
            emissiveIntensity: 0.025 
        });
        setupMaterial('wheatfinished.png', 'wheatfinished.png', { 
            transparent: true, 
            alphaTest: 0.5, 
            side: THREE.DoubleSide, 
            color: 0xFFFFFF, 
            emissive: 0x183a0e, 
            emissiveIntensity: 0.025 
        });
        setupMaterial('haybaleSide', 'haybaleside.png', { color: 0xeedd55, aoMapIntensity: 0.4 });
        setupMaterial('haybaleTopBottom', 'haybaletopbottom.png', { color: 0xeedd55, aoMapIntensity: 0.4 });
    }

    // Create mesh from blocks
    createMeshFromBlocks(blocks, offsetX, offsetY, offsetZ) {
        const geometries = {};
        const matNames = [
            'dirt', 'stone', 'smoothstone', 'logSide', 'logTopBottom', 'leaves', 'grassTop', 
            'grassSide', 'grassBottom', 'plank', 'craftingTableSide', 'craftingTableTop', 
            'oakdoor', 'oakdoorSide', 'birchdoor', 'birchdoorSide', 'grass_plant', 'bedrock', 
            'sand', 'sandstone', 'cacti', 'cobble', 'birchLogSide', 'birchLogTopBottom', 
            'birchLeaves', 'birchplank', 'snowGrassTop', 'snowGrassSide', 'snow', 'furnaceFront', 
            'furnaceSide', 'furnaceTopBottom', 'glass', 'newglass', 'oakSlab', 'birchSlab', 
            'chestFront', 'chestSide', 'chestTopBottom', 'farmland', 'seeds', 'wheatstage1', 
            'wheatstage2', 'wheatstage3', 'wheatfinished', 'haybaleSide', 'haybaleTopBottom'
        ];
        
        matNames.forEach(name => {
            geometries[name] = { vertices: [], indices: [], uvs: [], normals: [], vertexIndex: 0 };
        });

        try {
            const customBlocks = JSON.parse(localStorage.getItem('minecraft_custom_blocks') || '[]');
            customBlocks.forEach(block => {
                if (!geometries[block.id]) {
                    geometries[block.id] = { vertices: [], indices: [], uvs: [], normals: [], vertexIndex: 0 };
                }
            });
        } catch (error) {
            console.error('Error loading custom block geometries:', error);
        }

        const transparentBlocks = ['leaves', 'birchleaves', 'glass', 'newglass'];
        const nonCullingBlocks = ['oakdoor', 'birchdoor', 'oakslab', 'birchslab', 'farmland'];

        for (const [blockKey, blockType] of blocks.entries()) {
            if (blockKey.endsWith('_grass_decoration')) {
                const [coords] = blockKey.split('_grass_decoration');
                const [x, y, z] = coords.split(',').map(Number);
                this.createCrossedGrass(geometries.grass_plant, x + offsetX, y + offsetY, z + offsetZ);
                continue;
            }
            
            if (blockKey.endswith('_crop')) {
                const [coords] = blockKey.split('_crop');
                const [x, y, z] = coords.split(',').map(Number);
                this.createCropPlant(geometries[blockType], x + offsetX, y + offsetY, z + offsetZ);
                continue;
            }

            const worldX = x + offsetX;
            const worldY = y + offsetY;
            const worldZ = z + offsetZ;
            
            const blockGeometry = geometries[blockType];
            const blockMaterial = this.materials[blockType];

            if (!blockGeometry) {
                blockGeometry = {
                    vertices: [],
                    indices: [],
                    uvs: [],
                    normals: [],
                    vertexIndex: 0
                };
                geometries[blockType] = blockGeometry;
            }

            const faces = this.getFaceData(x, y, z, blockType);
            for (let i = 0; i < faces.length; i++) {
                const [faceVertices, faceIndices, normal] = faces[i];
                for (const vertex of faceVertices) {
                    blockGeometry.vertices.push(vertex[0], vertex[1], vertex[2]);
                }
                
                for (let n = 0; n < 4; n++) {
                    blockGeometry.normals.push(normal[0], normal[1], normal[2]);
                }
                
                blockGeometry.uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
                
                for (const index of faceIndices) {
                    blockGeometry.indices.push(index + blockGeometry.vertexIndex);
                }
                
                blockGeometry.vertexIndex += 4;
            }
        }
        
        const group = new THREE.Group();

        for (const name of geometries) {
            const geo = geometries[name];
            if (geo.vertices.length === 0) continue;

            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', new THREE.Float32BufferAttribute(geo.vertices, 3));
            geometry.setAttribute('normal', new THREE.Float32BufferAttribute(geo.normals, 3));
            geometry.setAttribute('uv', new THREE.Float32BufferAttribute(geo.uvs, 2));
            geometry.setIndex(geo.indices);

            const mesh = new THREE.Mesh(geometry, this.materials[name]);
            mesh.castShadow = mesh.receiveShadow = true;
            group.add(mesh);
        }

        return group;
    }

    // Get face data
    getFaceData(x, y, z, blockType) {
        const size = this.blockSize;
        
        if (blockType === 'farmland') {
            return [
                [[[0, 0, size], [size, 0, size], [size, 0.9, size], [0, 0.9, size]], [0, 1, 2, 0, 2, 3], [0, 0, 0]];
            }
        } else if (blockType === 'haybale') {
            return [
                [[[0, 0, size], [size, 0, size], [size, 0.5, size], [0, 0.5, size]], [0, 1, 2, 0, 2, 3], [0, 0, 0]];
        } else if (blockType === 'oakdoor' || blockType === 'birchdoor') {
            const doorType = blockType === 'birchdoor' ? 'birch' : 'oak';
            const doorGeometry = doorType === 'birch' ? 'birchdoor' : 'oakdoor';
            return [
                [[[0, 0, size], [size, 0, size], [size, 0.5, size], [0, 0.5, size]], [0, 1, 2, 0, 2, 3], [0, 0, 0]];
        } else if (blockType === 'oakslab' || blockType === 'birchslab') {
            const slabType = blockType === 'birchslab' ? 'birch' : 'oak';
            const slabGeometry = slabType === 'birch' ? 'birchslab' : 'oakslab';
            return [
                [[[0, 0, size], [size, 0, size], [size, 0.5, size], [0, 0.5, size]], [0, 1, 2, 0, 2, 3], [0, 0, 0]];
        } else {
            return [
                [[[0, 0, size], [size, 0, size], [size, size, size], [0, size, size]], [0, 1, 2, 0, 2, 3], [0, 0, 0]];
            }
        }
    }

    // Get biome at a specific location
    getBiomeAt(x, z) {
        const biomeValue = this.biomeNoise.noise2D(x * 0.0015, z * 0.0015);
        const secondaryNoise = this.biomeNoise.noise2D(x * 0.0015 + 500, z * 0.0015 + 500);
        const tertiaryNoise = this.biomeNoise.noise2D(x * 0.0015 + 1000, z * 0.0015 + 1000);
        const mountainNoise = this.biomeNoise.noise2D(x * 0.0015 + 1500, z * 0.0015 + 1500);
        const microVariation = this.blendNoise.noise2D(x * 0.05, z * 0.05) * 0.02;
        
        const hillsThreshold = 0.35, transitionWidth = 0.10 + microVariation;
        const desertThreshold = 0.2, desertTransitionWidth = 0.10 + microVariation;
        const multiforestThreshold = 0.2, forestTransitionWidth = 0.10 + microVariation;
        const mountainThreshold = 0.65, mountainTransitionWidth = 0.15 + microVariation;
        
        let hillsBlendFactor = 0, desertBlendFactor = 0, multiforestBlendFactor = 0, mountainBlendFactor = 0, flatlandsBlend = 1.0 - hillsBlendFactor - desertBlendFactor - multiforestBlendFactor - mountainBlendFactor;
        
        if (mountainNoise > mountainThreshold + mountainTransitionWidth) {
            mountainBlendFactor = 1.0;
        } else if (mountainNoise > mountainThreshold - mountainTransitionWidth) {
            const t = (mountainNoise - (mountainThreshold - mountainTransitionWidth)) / (mountainTransitionWidth * 2);
            mountainBlendFactor = this.smoothStep(t);
        }
        
        if (mountainBlendFactor < 0.8) {
            if (biomeValue > hillsThreshold + transitionWidth) {
                hillsBlendFactor = 1.0 - mountainBlendFactor;
            } else if (biomeValue > hillsThreshold - transitionWidth) {
                const t = (biomeValue - (hillsThreshold - transitionWidth)) / (transitionWidth * 2);
                hillsBlendFactor = this.smoothStep(t) * (1.0 - mountainBlendFactor);
            }
        }
        
        if (hillsBlendFactor + mountainBlendFactor < 0.9) {
            if (secondaryNoise > desertThreshold + desertTransitionWidth) {
                desertBlendFactor = 1.0 - Math.max(hillsBlendFactor, mountainBlendFactor);
            } else if (secondaryNoise > desertThreshold - desertTransitionWidth) {
                const t = (secondaryNoise - (desertThreshold - desertTransitionWidth)) / (desertTransitionWidth * 2);
                desertBlendFactor = this.smoothStep(t) * (1.0 - Math.max(hillsBlendFactor, mountainBlendFactor));
            }
        }
        
        if (desertBlendFactor + hillsBlendFactor + mountainBlendFactor < 0.9) {
            if (tertiaryNoise > multiforestThreshold + forestTransitionWidth) {
                multiforestBlendFactor = 1.0 - Math.max(desertBlendFactor, hillsBlendFactor, mountainBlendFactor);
            } else if (tertiaryNoise > multiforestThreshold - forestTransitionWidth) {
                const t = (tertiaryNoise - (multiforestThreshold - forestTransitionWidth)) / (forestTransitionWidth * 2);
                multiforestBlendFactor = this.smoothStep(t) * (1.0 - Math.max(desertBlendFactor, hillsBlendFactor, mountainBlendFactor));
            }
        }

        const biome = this.getBlendedBiome(hillsBlendFactor, desertBlendFactor, multiforestBlendFactor, mountainBlendFactor, flatlandsBlend);
        
        return biome;
    }

    // Get dominant biome
    getDominantBiome(hillsBlend, desertBlend, multiforestBlend, mountainBlend, flatlandsBlend) {
        const maxBlend = Math.max(hillsBlend, desertBlend, multiforestBlend, mountainBlend, flatlandsBlend);
        let dominantBiome;
        
        if (mountainBlend === maxBlend) {
            dominantBiome = this.biomes.mountains;
        } else if (hillsBlend === maxBlend) {
            dominantBiome = this.biomes.hills;
        } else if (desertBlend === maxBlend) {
            dominantBiome = this.biomes.desert;
        } else if (multiforestBlend === maxBlend) {
            dominantBiome = this.biomes.multiforest;
        } else {
            dominantBiome = this.biomes.flatlands;
        }
        
        return dominantBiome;
    }

    // Smooth step function
    smoothStep(t) {
        return t * t * (3 - 2 * t);
    }

    // Get blended biome name
    getBlendedBiomeName(hillsBlend, desertBlend, multiforestBlend, mountainBlend, flatlandsBlend) {
        const blends = [
            { type: "Mountains", value: mountainBlend },
            { type: "Hills", value: hillsBlend },
            { type: "Desert", value: desertBlend },
            { type: "Multi-forest", value: multiforestBlend },
            { type: "Flatlands", value: flatlandsBlend }
        ];
        
        blends.sort((a, b) => b.value - a.value);
        
        if (blends[0].type === "Mountains") {
            return "Mountain Range";
        } else if (blends[0].type === "Hills" && blends[1].type === "Desert" || blends[1].type === "Multi-forest") {
            return "Hill Desert";
        } else if (blends[0].type === "Hills" && blends[1].type === "Multiforest") {
            return "Forested Hills";
        } else if (blends[0].type === "Desert" && blends[1].type === "Hills" || blends[1].type === "Multiforest") {
            return "Desert Mountains";
        } else {
            return "Flatlands";
        }
    }

    // Get biome
    getBlendedBiome(hillsBlend, desertBlend, multiforestBlend, mountainBlend, flatlandsBlend) {
        const biome = this.getBlendedBiomeName(hillsBlend, desertBlend, multiforestBlend, mountainBlend, flatlandsBlend);
        const baseHeight = biome.baseHeight;
        const heightVariation = biome.heightVariation;
        const hilliness = biome.hilliness;
        const detailScale = biome.detailScale;
        const treeDensity = biome.treeDensity;
        const birchTreeRatio = biome.birchTreeRatio;
        const grassDensity = biome.grassDensity;
        const snowHeight = biome.snowHeight;
        const snowVariation = biome.snowVariation;
        const snowBlockThreshold = biome.snowBlockThreshold;
        const snowBlockVariation = biome.snowBlockVariation;
        const dominantBiome = biome;
        
        return {
            name: biome.name,
            baseHeight: baseHeight,
            heightVariation: heightVariation,
            hilliness: hilliness,
            detailScale: detailScale,
            treeDensity: treeDensity,
            birchTreeRatio: birchTreeRatio,
            grassDensity: grassDensity,
            dominantBiome: dominantBiome,
            snowHeight: snowHeight,
            snowVariation: snowVariation,
            snowBlockThreshold: snowBlockThreshold,
            snowBlockVariation: snowBlockVariation
        };
    }

    // Generate world
    generateWorld(centerChunkX, centerChunkZ) {
        for (let x = -this.renderDistance; x <= this.renderDistance; x++) {
            for (let z = -this.renderDistance; z <= this.renderDistance; z++) {
                const chunkX = centerChunkX + x;
                const chunkZ = centerChunkZ + z;
                const distSq = x * x + z * z;
                
                if (distSq <= this.renderDistance * this.renderDistance) {
                    this.generateChunk(chunkX, chunkZ);
                }
            }
        }
    }

    // Update chunks
    updateChunks(playerChunkX, playerChunkZ) {
        const chunksToShow = new Set();
        
        for (let x = -this.renderDistance; x <= this.renderDistance; x++) {
            for (let z = -this.renderDistance; z <= this.renderDistance; z++) {
                const chunkX = playerChunkX + x;
                const chunkZ = playerChunkZ + z;
                const distSq = x * x + z * z;
                
                if (distSq <= this.renderDistance * this.renderDistance) {
                    chunksToShow.add(`${chunkX},${chunkZ}`);
                    const chunk = this.chunks.get(`${chunkX},${chunkZ}`);
                    
                    if (chunk) {
                        if (!this.visibleChunks.has(`${chunkX},${chunkZ}`)) {
                            this.visibleChunks.add(`${chunkX},${chunkZ}`);
                            if (chunk.mesh) {
                                this.scene.add(chunk.mesh);
                            }
                        }
                    } else {
                        this.generateChunk(chunkX, chunkZ);
                    }
                }
            }
        }
        
        for (const chunkKey of this.visibleChunks) {
            if (!chunksToShow.has(chunkKey)) {
                const chunk = this.chunks.get(chunkKey);
                if (chunk && chunk.mesh) {
                    this.scene.remove(chunk.mesh);
                }
                this.visibleChunks.delete(chunkKey);
            }
        }
    }

    // Ensure chunk loaded
    ensureChunkLoaded(chunkX, chunkZ) {
        const chunkKey = `${chunkX},${chunkZ}`;
        if (!this.chunks.has(chunkKey)) {
            this.generateChunk(chunkX, chunkZ);
        }
    }

    // Generate chunk
    generateChunk(chunkX, chunkZ) {
        const chunkKey = `${chunkX},${chunkZ}`;
        if (this.worldData && this.worldData.chunks) {
            const savedChunk = this.worldData.chunks[chunkKey];
            if (savedChunk) {
                for (const [blockKey, blockType] of Object.entries(savedChunk)) {
                    blocks.set(blockKey, blockType);
                    hasExistingData = true;
                }
                isModified = true;
            }
        }
        
        const worldOffsetX = chunkX * this.chunkSize;
        const worldOffsetZ = chunkZ * this.chunkSize;
        
        const treesToGenerate = [];
        const cactiToGenerate = [];
        const vegetationPositions = new Set();
        const grassToGenerate = [];

        if (needsNaturalTerrain) {
            this.generateNormalTerrain(blocks, worldOffsetX, worldOffsetZ, treesToGenerate, cactiToGenerate, grassToGenerate, vegetationPositions);
        } else if (this.isSuperflat) {
            generateSuperflat(blocks, this.chunkSize);
        }

        if (!hasExistingData) {
            if (!this.isSuperflat) {
                for (const tree of treesToGenerate) {
                    if (this.isSlab(blockType)) {
                        this.generateBirchTree(blocks, tree.x, tree.y, tree.z);
                    } else {
                        this.generateTree(blocks, tree.x, tree.y, tree.z);
                    }
                }
                
                for (const cactus of cactiToGenerate) {
                    this.generateCactus(blocks, cactus.x, cactus.y, cactus.z);
                }
                
                for (const grass of grassToGenerate) {
                    blocks.set(`${grass.x},${grass.y}`, 'tall_grass');
                }
            }
        }

        const mesh = this.createMeshFromBlocks(blocks, worldOffsetX, 0, worldOffsetZ);

        this.chunks.set(chunkKey, {
            blocks,
            mesh,
            x: chunkX,
            z: chunkZ,
            isDirty: isModified,
            neighbors: {}
        });
        
        this.connectChunkNeighbors(chunkX, chunkZ);
        
        if (isModified) {
            this.dirtyChunks.add(chunkKey);
        }
    }

    // Connect chunk neighbors
    connectChunkNeighbors(chunkX, chunkZ) {
        const chunk = this.chunks.get(`${chunkX},${chunkZ}`);

        const neighbors = [
            { x: 1, z: 0, dir: 'east' },
            { x: -1, z: 0, dir: 'west' },
            { x: 0, z: 1, dir: 'south' },
            { x: 0, z: -1, dir: 'north' },
        ];
        
        for (const neighbor of neighbors) {
            const nx = chunkX + neighbor.x;
            const nz = chunkZ + neighbor.z;
            const neighborKey = `${nx},${nz}`;
            const neighborChunk = this.chunks.get(neighborKey);
            
            if (neighborChunk) {
                chunk.neighbors[neighbor.dir] = neighborChunk;
                neighborChunk.neighbors[getOppositeDirection(neighbor.dir)] = chunk;
            }
        }
    }
    
    // Get opposite direction
    getOppositeDirection(direction) {
        switch (direction) {
            case 'east': return 'west';
            case 'west': return 'east';
            case 'north': return 'south';
            case 'south': return 'north';
            default: return direction;
        }
    }

    // Process rebuild queue
    processRebuildQueue() {
        if (this.rebuildQueue.length === 0 || this.isProcessingRebuilds) return;
        
        this.isProcessingRebuilds = true;
        let rebuildsThisFrame = 0;
        
        while (rebuildsThisFrame < this.maxRebuildsPerFrame && this.rebuildQueue.length > 0) {
            const { chunkKey } = this.rebuildQueue.shift();
            const chunk = this.chunks.get(chunkKey);
            
            if (chunk && chunk.isDirty) {
                this.rebuildChunkMesh(chunk);
                rebuildsThisFrame++;
            }
        }
        
        this.isProcessingRebuilds = false;
    }

    // Rebuild chunk mesh
    rebuildChunkMesh(chunk) {
        if (chunk.mesh) {
            if (this.visibleChunks.has(`${chunk.x},${chunk.z}`)) {
                this.scene.remove(chunk.mesh);
            }
            
            chunk.mesh = this.createMeshFromBlocks(chunk.blocks, chunk.x * this.chunkSize, 0, chunk.z * this.chunkSize);
            
            if (this.visibleChunks.has(`${chunk.x},${chunk.z}`)) {
                this.scene.add(chunk.mesh);
            }
        }
    }
    
    // Toggle door
    toggleDoor(x, y, z) {
        return this.door.toggle(x, y, z, this);
    }

    // Is position colliding
    isPositionColliding(position) {
        const x = Math.floor(position.x);
        const y = Math.floor(position.y);
        const z = Math.floor(position.z);
        
        const block = this.getBlock(x, y, z);
        
        if (!block) return false;
        
        if (block === 'oakdoor' || block === 'birchdoor') {
            const isOpen = this.door.isOpen(x, y, z);
            
            if (isOpen) {
                const localX = position.x - x;
                const localZ = position.z - z;
                
                const orientation = this.door.getOrientation(x, y, z);
                
                const doorThickness = this.door.thickness;
                
                switch(orientation) {
                    case 0: 
                        if (localX > doorThickness) return false;
                        break;
                    case 1: 
                        if (localZ > doorThickness) return false;
                        break;
                    case 2: 
                        if (localX < 1 - doorThickness) return false;
                        break;
                    case 3: 
                        if (localZ < 1 - doorThickness) return false;
                        break;
                }
            }
        }
        
        return this.isBlockSolid(x, y, z);
    }

    // Get block
    getBlock(x, y, z) {
        const chunkX = Math.floor(x / this.chunkSize);
        const chunkZ = Math.floor(z / this.chunkSize);
        const chunkKey = `${chunkX},${chunkZ}`;

        const chunk = this.chunks.get(chunkKey);
        if (!chunk) return null;

        const localX = ((x % this.chunkSize) + this.chunkSize) % this.chunkSize;
        const localZ = ((z % this.chunkSize) + this.chunkSize) % this.chunkSize;

        const blockKey = `${localX},${y},${localZ}`;
        return chunk.blocks.get(blockKey);
    }

    // Is block solid
    isBlockSolid(x, y, z) {
        const block = this.getBlock(x, y, z);
        return block != null;
    }
    
    // Is slab
    isSlab(blockType) {
        return blockType === 'oakslab' || blockType === 'birchslab';
    }

    // Get item texture
    getItemTexture(blockType) {
        switch(blockType) {
            case 'dirt': return 'dirt.png';
            case 'stone': return 'stone.png';
            case 'smoothstone': return 'smoothstone.png';
            case 'cobble': return 'cobbles.png';
            case 'wood': return 'logtopbottom.png';
            case 'birchwood': return 'birchlogtopbottom.png';
            case 'leaves': return 'leaves.png';
            case 'birchleaves': return 'birchleaves.png';
            case 'plank': return 'plank.png';
            case 'birchplank': return 'birchplank.png';
            case 'craftingtable': return 'cftopbottom.png';
            case 'oakdoor': return 'door.png';
            case 'birchdoor': return 'birchdoor.png';
            case 'sand': return 'sand.png';
            case 'sandstone': return 'sandstone.png';
            case 'cacti': return 'cacti.png';
            case 'furnace': return 'furnaceunlit.png';
            case 'glass': return 'glass.png';
            case 'snow': return 'snow.png';
            case 'stick': return 'stick.png';
            case 'oakslab': return 'plank.png';
            case 'birchslab': return 'birchplank.png';
            case 'chest': return 'chestfront.png';
            case 'woodpickaxe': return 'woodpickaxe.png';
            case 'stonepickaxe': return 'stonepickaxe.png';
            case 'woodhoe': return 'woodhoe.png'; 
            case 'farmland': return 'farmland.png';
            case 'seeds': return 'seeds.png';
            case 'haybale': return 'haybaletopbottom.png';
            case 'wheat': return 'wheat.png';
            case 'newglass': return 'newglass.png';
            default: return 'dirt.png';
        }
        
        if (this.textureCache[blockType]) {
            return this.textureCache[blockType];
        }
        
        const img = new Image();
        img.src = this.getItemTexture(blockType);
        this.textureCache[blockType] = img;
        
        return img.src;
    }
    
    // Update inventory displays
    updateAllDisplays() {
        for (let i = 0; i < this.slots.length; i++) {
            this.updateSlotUI(i);
            this.updateInventoryHotbarUI(i);
        }

        for (let i = 0; i < this.mainSlots.length; i++) {
            this.updateInventorySlotUI(i);
        }

        const craftingTableInventory = document.getElementById('crafting-table-inventory');
        if (craftingTableInventory) {
            craftingTableInventory.innerHTML = '';
            for (let i = 0; i < this.mainSlots.length; i++) {
                this.updateCraftingTableInventorySlotUI(i);
            }
        }

        const craftingTableHotbar = document.getElementById('crafting-table-hotbar');
        if (craftingTableHotbar) {
            craftingTableHotbar.innerHTML = '';
            for (let i = 0; i < this.slots.length; i++) {
                this.updateCraftingTableHotbarUI(i);
            }
        }

        const furnaceInventory = document.getElementById('furnace-inventory');
        if (furnaceInventory) {
            furnaceInventory.innerHTML = '';
            for (let i = 0; i < this.mainSlots.length; i++) {
                this.updateFurnaceInventorySlotUI(i);
            }
        }

        const furnaceHotbar = document.getElementById('furnace-hotbar');
        if (furnaceHotbar) {
            furnaceHotbar.innerHTML = '';
            for (let i = 0; i < this.slots.length; i++) {
                this.updateFurnaceHotbarUI(i);
            }
        }

        const chestInventory = document.getElementById('chest-inventory');
        if (chestInventory) {
            chestInventory.innerHTML = '';
            for (let i = 0; i < this.mainSlots.length; i++) {
                this.updateChestDisplay();
            }
        }

        const chestPlayerInventory = document.getElementById('chest-player-inventory');
        if (chestPlayerInventory) {
            chestPlayerInventory.innerHTML = '';
            for (let i = 0; i < this.mainSlots.length; i++) {
                this.updateChestDisplay();
            }
        }

        const chestPlayerHotbar = document.getElementById('chest-player-hotbar');
        if (chestPlayerHotbar) {
            chestPlayerHotbar.innerHTML = '';
            for (let i = 0; i < this.slots.length; i++) {
                this.updateChestDisplay();
            }
        }
    }

    updateSlotUI(index) {
        const slot = this.slots[index];
        const itemEl = document.getElementById(`item-${index}`);
        const countEl = document.getElementById(`count-${index}`);

        if (slot.type && slot.count > 0) {
            itemEl.style.backgroundImage = `url('${this.getItemTexture(slot.type)}')`;
            
            // Add special class for slab items
            if (this.isSlab(slot.type)) {
                itemEl.classList.add('slab-item');
            } else {
                itemEl.classList.remove('slab-item');
            }

            if (slot.count > 1) {
                countEl.textContent = slot.count;
            } else {
                countEl.textContent = '';
            }
        } else {
            itemEl.style.backgroundImage = 'none';
            itemEl.classList.remove('slab-item');
            countEl.textContent = '';
        }
    }

    updateInventorySlotUI(index) {
        const slot = document.querySelector(`[data-slot="inventory-${index}"]`);
        if (!slot) return;

        slot.innerHTML = '';
        
        const itemData = this.mainSlots[index];
        if (itemData.type && itemData.count > 0) {
            const item = document.createElement('div');
            item.className = 'item-stack';
            if (this.isSlab(itemData.type)) {
                item.classList.add('slab-item');
            }

            item.style.backgroundImage = `url('${this.getItemTexture(itemData.type)}')`;

            if (itemData.count > 1) {
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = itemData.count;
                item.appendChild(count);
            }

            slot.appendChild(item);
        }
    }

    updateInventoryHotbarUI(index) {
        const slot = document.querySelector(`#inventory-hotbar [data-slot="hotbar-${index}"]`);
        if (!slot) return;

        slot.innerHTML = '';
        
        const itemData = this.slots[index];
        if (itemData.type && itemData.count > 0) {
            const item = document.createElement('div');
            item.className = 'item-stack';
            if (this.isSlab(itemData.type)) {
                item.classList.add('slab-item');
            }

            item.style.backgroundImage = `url('${this.getItemTexture(itemData.type)}')`;

            if (itemData.count > 1) {
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = itemData.count;
                item.appendChild(count);
            }

            slot.appendChild(item);
        }

        if (index === this.selectedSlot) {
            slot.classList.add('selected');
        } else {
            slot.classList.remove('selected');
        }
    }

    updateCraftingSlotUI(index) {
        const slot = document.querySelector(`[data-slot="craft-${index}"]`);
        if (!slot) return;

        slot.innerHTML = '';
        
        const itemData = this.craftingSlots[index];
        if (itemData.type && itemData.count > 0) {
            const item = document.createElement('div');
            item.className = 'item-stack';
            if (this.isSlab(itemData.type)) {
                item.classList.add('slab-item');
            }

            item.style.backgroundImage = `url('${this.getItemTexture(itemData.type)}')`;

            if (itemData.count > 1) {
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = itemData.count;
                item.appendChild(count);
            }

            slot.appendChild(item);
        }
    }

    updateTableCraftingSlotUI(index) {
        const slot = document.querySelector(`[data-slot="table-craft-${index}"]`);
        if (!slot) return;

        slot.innerHTML = '';
        
        const itemData = this.tableCraftingSlots[index];
        if (itemData.type && itemData.count > 0) {
            const item = document.createElement('div');
            item.className = 'item-stack';
            if (this.isSlab(itemData.type)) {
                item.classList.add('slab-item');
            }

            item.style.backgroundImage = `url('${this.getItemTexture(itemData.type)}')`;

            if (itemData.count > 1) {
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = itemData.count;
                item.appendChild(count);
            }

            slot.appendChild(item);
        }
    }

    updateFurnaceSlotUI(index) {
        const slot = document.querySelector('[data-slot="furnace-input"]');
        if (!slot) return;

        slot.innerHTML = '';
        
        const itemData = this.furnaceInput;
        if (itemData.type && itemData.count > 0) {
            const item = document.createElement('div');
            item.className = 'item-stack';
            item.style.backgroundImage = `url('${this.getItemTexture(itemData.type)}')`;

            if (itemData.count > 1) {
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = itemData.count;
                item.appendChild(count);
            }

            slot.appendChild(item);
        }
    }

    updateFurnaceFuelSlotUI(index) {
        const slot = document.querySelector('[data-slot="furnace-fuel"]');
        if (!slot) return;

        slot.innerHTML = '';
        
        const itemData = this.furnaceFuel;
        if (itemData.type && itemData.count > 0) {
            const item = document.createElement('div');
            item.className = 'item-stack';
            item.style.backgroundImage = `url('${this.getItemTexture(itemData.type)}')`;

            if (itemData.count > 1) {
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = itemData.count;
                item.appendChild(count);
            }

            slot.appendChild(item);
        }
    }

    updateFurnaceResultSlotUI(index) {
        const slot = document.querySelector('[data-slot="furnace-result"]');
        if (!slot) return;

        slot.innerHTML = '';
        
        const itemData = this.furnaceResult;
        if (itemData.type && itemData.count > 0) {
            const item = document.createElement('div');
            item.className = 'item-stack';
            item.style.backgroundImage = `url('${this.getItemTexture(itemData.type)}')`;

            if (itemData.count > 1) {
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = itemData.count;
                item.appendChild(count);
            }

            slot.appendChild(item);
        }
    }

    updateFurnaceInventorySlotUI(index) {
        const slot = document.querySelector(`#furnace-inventory [data-slot="inventory-${index}"]`);
        if (!slot) return;

        slot.innerHTML = '';
        
        const itemData = this.mainSlots[index];
        if (itemData.type && itemData.count > 0) {
            const item = document.createElement('div');
            item.className = 'item-stack';
            if (this.isSlab(itemData.type)) {
                item.classList.add('slab-item');
            }

            item.style.backgroundImage = `url('${this.getItemTexture(itemData.type)}')`;

            if (itemData.count > 1) {
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = itemData.count;
                item.appendChild(count);
            }

            slot.appendChild(item);
        }
    }

    updateCraftingTableInventorySlotUI(index) {
        const slot = document.querySelector(`#crafting-table-inventory [data-slot="inventory-${index}"]`);
        if (!slot) return;

        slot.innerHTML = '';
        
        const itemData = this.mainSlots[index];
        if (itemData.type && itemData.count > 0) {
            const item = document.createElement('div');
            item.className = 'item-stack';
            if (this.isSlab(itemData.type)) {
                item.classList.add('slab-item');
            }

            item.style.backgroundImage = `url('${this.getItemTexture(itemData.type)}')`;

            if (itemData.count > 1) {
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = itemData.count;
                item.appendChild(count);
            }

            slot.appendChild(item);
        }
    }

    updateCraftingTableHotbarUI(index) {
        const slot = document.querySelector(`#crafting-table-hotbar [data-slot="hotbar-${index}"]`);
        if (!slot) return;

        slot.innerHTML = '';
        
        const itemData = this.slots[index];
        if (itemData.type && itemData.count > 0) {
            const item = document.createElement('div');
            item.className = 'item-stack';
            if (this.isSlab(itemData.type)) {
                item.classList.add('slab-item');
            }

            item.style.backgroundImage = `url('${this.getItemTexture(itemData.type)}')`;

            if (itemData.count > 1) {
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = itemData.count;
                item.appendChild(count);
            }

            slot.appendChild(item);
        }

        if (index === this.selectedSlot) {
            slot.classList.add('selected');
        } else {
            slot.classList.remove('selected');
        }
    }

    updateQuickCraftSidebar() {
        const quickCraftList = document.getElementById('quick-craft-list');
        if (!quickCraftList) return;

        quickCraftList.innerHTML = '';
        
        const availableItems = {};

        [...this.slots, ...this.mainSlots].forEach(slot => {
            if (slot.type && slot.count > 0) {
                if (!availableItems[slot.type]) {
                    availableItems[slot.type] = 0;
                }
                availableItems[slot.type] += slot.count;
            }
        });

        const craftableRecipes = [];

        for (const recipe of this.tableRecipes) {
            const tempAvailable = { ...availableItems };
            let canCraft = true;

            const requiredItems = {};
            recipe.pattern.forEach(item => {
                if (item) {
                    if (!requiredItems[item]) {
                        requiredItems[item] = 0;
                    }
                    requiredItems[item]++;
                }
            });

            for (const [itemType, count] of Object.entries(requiredItems)) {
                if (!tempAvailable[itemType] || tempAvailable[itemType] < count) {
                    canCraft = false;
                    break;
                }
            }

            if (canCraft) {
                if (!craftableRecipes.some(r => r.result.type === recipe.result.type)) {
                    craftableRecipes.push(recipe);
                }
            }
        }

        craftableRecipes.forEach(recipe => {
            const recipeItem = document.createElement('div');
            recipeItem.className = 'quick-craft-item';

            const resultIcon = document.createElement('div');
            resultIcon.className = 'quick-craft-icon';
            resultIcon.style.backgroundImage = `url('${this.getItemTexture(recipe.result.type)}')`;

            const recipeInfo = document.createElement('div');
            recipeInfo.className = 'quick-craft-info';

            const recipeName = document.createElement('div');
            recipeName.className = 'quick-craft-name';
            recipeName.textContent = recipe.displayName;

            const recipeIngredients = document.createElement('div');
            recipeIngredients.className = 'quick-craft-ingredients';
            recipeIngredients.textContent = recipe.ingredients.join(', ');

            recipeItem.appendChild(resultIcon);
            recipeItem.appendChild(recipeInfo);

            quickCraftList.appendChild(recipeItem);
        });

        if (craftableRecipes.length === 0) {
            const noRecipes = document.createElement('div');
            noRecipes.className = 'no-recipes';
            noRecipes.textContent = 'No recipes available with current items';
            quickCraftList.appendChild(noRecipes);
        }
    }

    addItemToFirstAvailableSlot(item) {
        if (item.count <= 0) return;
        
        for (let i = 0; i < this.slots.length; i++) {
            if (!this.slots[i].type) {
                Object.assign(this.slots[i], item);
                return true;
            }
        }

        for (let i = 0; i < this.mainSlots.length; i++) {
            if (!this.mainSlots[i].type) {
                Object.assign(this.mainSlots[i], item);
                return true;
            }
        }

        for (let i = 0; i < this.slots.length; i++) {
            if (this.slots[i].type === item.type &&
                this.slots[i].count + item.count <= this.maxStackSize) {
                this.slots[i].count += item.count;
                this.updateSlotUI(i);
                this.updateInventoryHotbarUI(i);

                if (i === this.selectedSlot && this._onItemChange) {
                    this._onItemChange();
                }

                return true;
            }
        }

        for (let i = 0; i < this.mainSlots.length; i++) {
            if (this.mainSlots[i].type === item.type &&
                this.mainSlots[i].count + item.count <= this.maxStackSize) {
                this.mainSlots[i].count += item.count;
                this.updateInventorySlotUI(i);
                return true;
            }
        }

        return false;
    }

    removeItemFromInventory(itemType) {
        for (let i = 0; i < this.slots.length; i++) {
            if (this.slots[i].type === itemType && this.slots[i].count > 0) {
                this.slots[i].count--;
                if (this.slots[i].count === 0) {
                    this.slots[i].type = null;
                }
                return true;
            }
        }

        for (let i = 0; i < this.mainSlots.length; i++) {
            if (this.mainSlots[i].type === itemType && this.mainSlots[i].count > 0) {
                this.mainSlots[i].count--;
                if (this.mainSlots[i].count === 0) {
                    this.mainSlots[i].type = null;
                }
                return true;
            }
        }

        return false;
    }

    updateFurnaceDisplay() {
        const inputSlot = document.querySelector('[data-slot="furnace-input"]');
        inputSlot.innerHTML = '';

        if (this.furnaceInput.type && this.furnaceInput.count > 0) {
            const item = document.createElement('div');
            item.className = 'item-stack';
            item.style.backgroundImage = `url('${this.getItemTexture(this.furnaceInput.type)}')`;

            if (this.furnaceInput.count > 1) {
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = this.furnaceInput.count;
                item.appendChild(count);
            }

            inputSlot.appendChild(item);
        }

        const fuelSlot = document.querySelector('[data-slot="furnace-fuel"]');
        fuelSlot.innerHTML = '';

        if (this.furnaceFuel.type && this.furnaceFuel.count > 0) {
            const item = document.createElement('div');
            item.className = 'item-stack';
            item.style.backgroundImage = `url('${this.getItemTexture(this.furnaceFuel.type)}')`;

            if (this.furnaceFuel.count > 1) {
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = this.furnaceFuel.count;
                item.appendChild(count);
            }

            fuelSlot.appendChild(item);
        }

        const resultSlot = document.querySelector('[data-slot="furnace-result"]');
        resultSlot.innerHTML = '';

        if (this.furnaceResult.type && this.furnaceResult.count > 0) {
            const item = document.createElement('div');
            item.className = 'item-stack';
            item.style.backgroundImage = `url('${this.getItemTexture(this.furnaceResult.type)}')`;

            if (this.furnaceResult.count > 1) {
                const count = document.createElement('div');
                count.className = 'item-count';
                count.textContent = this.furnaceResult.count;
                item.appendChild(count);
            }

            resultSlot.appendChild(item);
        }

        for (let i = 0; i < this.mainSlots.length; i++) {
            this.updateFurnaceInventorySlotUI(i);
        }

        for (let i = 0; i < this.slots.length; i++) {
            this.updateFurnaceHotbarUI(i);
        }

        const fireIcon = document.querySelector('.furnace-fire');
        if (fireIcon) {
            if (this.furnaceActive && this.burnTimeLeft > 0) {
                fireIcon.textContent = '';
                fireIcon.style.opacity = '1';
                fireIcon.classList.add('active');
                
                const burnProgress = this.burnTimeLeft / this.maxBurnTime;
                fireIcon.style.background = `linear-gradient(to top,