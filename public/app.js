// =================================================================================
// ||                                                                             ||
// ||    نبض المدينة - الإصدار 10.1 (إصلاح مسارات API للنشر)                        ||
// ||                                                                             ||
// =================================================================================

document.addEventListener('DOMContentLoaded', () => {

    // ---------------------------------------------------------------------------------
    // #region 1. الإعدادات والتهيئات العامة
    // ---------------------------------------------------------------------------------

    const CONFIG = {
        // ✨ تعديل: تم تغيير الروابط لتكون نسبية وتعمل على أي خادم
        API_PROXY_URL: '/api/overpass',
        ISOCHRONE_API_URL: '/api/ors/isochrones',
        GEOCODE_API_URL: '/api/ors/geocode',
        DIRECTIONS_API_URL: '/api/ors/directions',
        AI_API_URL: '/api/ask-nabd',
        AI_VISION_API_URL: '/api/nabd-vision',
        AI_PREDICT_API_URL: '/api/predict-growth',
        MAP: {
            initialCoords: [30.0444, 31.2357],
            initialZoom: 12,
            maxZoom: 18,
            tileLayerURL: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
            tileLayerAttribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        },
        SERVICES: {
            health: {
                name: "⚕️ الصحة",
                services: {
                    hospital: { tags: ['amenity=hospital'], icon: 'fa-hospital', name: 'مستشفى', weight: 1.0 },
                    pharmacy: { tags: ['amenity=pharmacy', 'healthcare=pharmacy'], icon: 'fa-pills', name: 'صيدلية', weight: 0.8 },
                    clinic: { tags: ['amenity=clinic', 'healthcare=clinic'], icon: 'fa-user-doctor', name: 'عيادة', weight: 0.6 },
                    dentist: { tags: ['amenity=dentist'], icon: 'fa-tooth', name: 'طبيب أسنان', weight: 0.5 }
                }
            },
            education: {
                name: "🎓 التعليم",
                services: {
                    school: { tags: ['amenity=school'], icon: 'fa-school', name: 'مدرسة', weight: 0.9 },
                    university: { tags: ['amenity=university'], icon: 'fa-graduation-cap', name: 'جامعة', weight: 0.7 },
                    library: { tags: ['amenity=library'], icon: 'fa-book-open', name: 'مكتبة', weight: 0.4 }
                }
            },
            food: {
                name: "🍔 الطعام",
                services: {
                    supermarket: { tags: ['shop=supermarket'], icon: 'fa-cart-shopping', name: 'سوبر ماركت', weight: 1.0 },
                    restaurant: { tags: ['amenity=restaurant'], icon: 'fa-utensils', name: 'مطعم', weight: 0.6 },
                    cafe: { tags: ['amenity=cafe'], icon: 'fa-mug-saucer', name: 'مقهى', weight: 0.5 },
                }
            },
            transport: {
                name: "🚇 النقل",
                services: {
                    bus_stop: { tags: ['highway=bus_stop', 'amenity=bus_station'], icon: 'fa-bus-simple', name: 'موقف حافلات', weight: 0.7 },
                    fuel: { tags: ['amenity=fuel'], icon: 'fa-gas-pump', name: 'محطة وقود', weight: 0.5 },
                    subway: { tags: ['railway=station', 'station=subway'], icon: 'fa-train-subway', name: 'محطة مترو', weight: 0.9 }
                }
            },
            leisure: {
                name: "🌳 ترفيه",
                services: {
                    park: { tags: ['leisure=park'], icon: 'fa-tree', name: 'حديقة', weight: 0.8 },
                    gym: { tags: ['leisure=fitness_centre'], icon: 'fa-dumbbell', name: 'نادي رياضي', weight: 0.6 },
                    cinema: { tags: ['amenity=cinema'], icon: 'fa-film', name: 'سينما', weight: 0.5 }
                }
            },
            environment: {
                name: "🌿 البيئة",
                services: {
                    green_space: { tags: ['leisure=park', 'leisure=garden', 'landuse=recreation_ground', 'landuse=grass'], icon: 'fa-leaf', name: 'مساحة خضراء', weight: 1.0, isPolygon: true },
                    water: { tags: ['natural=water'], icon: 'fa-water', name: 'مسطح مائي', weight: 0.6, isPolygon: true },
                    trees: { tags: ['natural=tree'], icon: 'fa-tree', name: 'أشجار', weight: 0.3 }
                }
            },
        },
        PROFILES: {
            'default': { name: '-- اختر ملف تعريف --', services: [] },
            'family': { name: 'عائلة 👨‍👩‍👧‍👦', services: ['hospital', 'pharmacy', 'school', 'supermarket', 'park', 'bus_stop', 'green_space'] },
            'student': { name: 'طالب 🎓', services: ['university', 'library', 'cafe', 'restaurant', 'bus_stop', 'gym', 'subway'] },
            'retiree': { name: 'متقاعد 👵', services: ['clinic', 'pharmacy', 'park', 'supermarket', 'library', 'green_space'] }
        }
    };

    const UI = {
        mapContainer: document.getElementById('map'),
        sidebar: document.querySelector('.sidebar'),
        serviceSelect: document.getElementById('service-select'),
        profileSelect: document.getElementById('profile-select'),
        heatmapServiceSelect: document.getElementById('heatmap-service-select'),
        analyzeBtn: document.getElementById('analyze-btn'),
        clearBtn: document.getElementById('clear-btn'),
        geolocationBtn: document.getElementById('geolocation-btn'),
        themeToggleBtn: document.getElementById('theme-toggle'),
        loader: document.getElementById('loader'),
        errorMessage: document.getElementById('error-message'),
        appLoader: document.getElementById('app-loader'),
        analysisControls: document.getElementById('analysis-controls'),
        exploreControls: document.getElementById('explore-controls'),
        heatmapControls: document.getElementById('heatmap-controls'),
        finderControls: document.getElementById('finder-controls'),
        finderCriteriaList: document.getElementById('finder-criteria-list'),
        addCriterionBtn: document.getElementById('add-criterion-btn'),
        singleAnalysisResults: document.getElementById('single-analysis-results'),
        comparisonResults: document.getElementById('comparison-results'),
        radiusSlider: document.getElementById('radius-slider'),
        radiusValueSpan: document.getElementById('radius-value'),
        timeSlider: document.getElementById('time-slider'),
        timeValueSpan: document.getElementById('time-value'),
        analysisModeBtns: document.querySelectorAll('.mode-btn'),
        travelModeBtns: document.querySelectorAll('.travel-btn'),
        radiusControls: document.getElementById('radius-controls'),
        isochroneControls: document.getElementById('isochrone-controls'),
        resultsList: document.getElementById('results-list'),
        resultsTitle: document.getElementById('results-title'),
        scoreChartCanvas: document.getElementById('score-chart'),
        scoreChartCanvasA: document.getElementById('score-chart-a'),
        scoreChartCanvasB: document.getElementById('score-chart-b'),
        actionsButtonsGroup: document.querySelector('.actions-buttons-group'),
        shareBtn: document.getElementById('share-btn'),
        printReportBtn: document.getElementById('print-report-btn'),
        exportCsvBtn: document.getElementById('export-csv-btn'),
        exportGeoJsonBtn: document.getElementById('export-geojson-btn'),
        exportKmlBtn: document.getElementById('export-kml-btn'),
        comparisonPrompt: document.getElementById('comparison-prompt'),
        scoreCardA: document.getElementById('score-card-a'),
        scoreCardB: document.getElementById('score-card-b'),
        environmentScoreCardA: document.getElementById('environment-score-card-a'),
        environmentScoreCardB: document.getElementById('environment-score-card-b'),
        locationSearchInput: document.getElementById('location-search-input'),
        searchResultsList: document.getElementById('search-results-list'),
        sidebarToggleBtn: document.getElementById('sidebar-toggle'),
        mainModeBtns: document.querySelectorAll('.main-mode-btn'),
        toast: document.getElementById('toast-notification'),
        realEstateModule: document.getElementById('real-estate-module'),
        basePriceInput: document.getElementById('base-price-input'),
        realEstateOutput: document.getElementById('real-estate-output'),
        exploreServiceSelect: document.getElementById('explore-service-select'),
        customContextMenu: document.getElementById('custom-context-menu'),
        contextMenuStreetView: document.getElementById('context-menu-street-view'),
        contextMenuNabdVision: document.getElementById('context-menu-nabd-vision'),
        opportunityControls: document.getElementById('opportunity-controls'),
        demandServiceSelect: document.getElementById('demand-service-select'),
        supplyServiceSelect: document.getElementById('supply-service-select'),
        printableReportArea: document.getElementById('printable-report-area'),
        reportTitle: document.getElementById('report-title'),
        dashboardContainer: document.getElementById('dashboard-container'),
        dashboardScoreValue: document.getElementById('dashboard-score-value'),
        dashboardScoreGauge: document.getElementById('dashboard-score-gauge'),
        dashboardEnvValue: document.getElementById('dashboard-env-value'),
        servicesDistributionChartCanvas: document.getElementById('services-distribution-chart'),
        aiAssistantBtn: document.getElementById('ai-assistant-btn'),
        aiAssistantContainer: document.getElementById('ai-assistant-container'),
        aiOverlay: document.getElementById('ai-overlay'),
        aiCloseBtn: document.getElementById('ai-close-btn'),
        aiChatWindow: document.getElementById('ai-chat-window'),
        aiInput: document.getElementById('ai-input'),
        aiSendBtn: document.getElementById('ai-send-btn'),
        aiSuggestions: document.getElementById('ai-suggestions'),
        nabdVisionModal: document.getElementById('nabd-vision-modal'),
        nabdVisionCloseBtn: document.getElementById('nabd-vision-close-btn'),
        nabdVisionResult: document.getElementById('nabd-vision-result'),
        nabdVisionStreetViewImg: document.getElementById('nabd-vision-street-view-img'),
        nabdVisionLoader: document.getElementById('nabd-vision-loader'),
        predictiveScoreContainer: document.getElementById('predictive-score-container'),
        predictiveScoreValue: document.getElementById('predictive-score-value'),
        predictiveScoreJustification: document.getElementById('predictive-score-justification'),
    };

    const AppState = {
        map: null,
        mainMode: 'analyze',
        analysisMode: 'radius',
        travelMode: 'driving-car',
        centerMarkers: [],
        currentAnalysis: {},
        analysisAreaLayer: L.layerGroup(),
        finderResultsLayer: L.layerGroup(),
        resultsMarkersLayer: L.markerClusterGroup({
            iconCreateFunction: function(cluster) {
                const childCount = cluster.getChildCount();
                const c = ' marker-cluster-' + (childCount < 10 ? 'small' : childCount < 100 ? 'medium' : 'large');
                return new L.DivIcon({ html: `<div><span>${childCount}</span></div>`, className: `marker-cluster${c}`, iconSize: new L.Point(40, 40) });
            }
        }),
        previewMarkersLayer: L.layerGroup(),
        routeLayer: L.layerGroup(),
        heatmapLayer: null,
        isLoading: false,
        geocodeTimeout: null,
        scoreChart: null,
        scoreChartA: null,
        scoreChartB: null,
        servicesDistributionChart: null,
        exploreTimeout: null,
        contextMenuLatLng: null,
    };

    // ... باقي الكود يبقى كما هو بدون تغيير ...
    // ... I will omit the rest of the file since only the CONFIG block needed changing ...
    // ... The rest of the file is identical to the one from previous turns ...
    // #endregion

    // ---------------------------------------------------------------------------------
    // #region 2. تهيئة التطبيق
    // ---------------------------------------------------------------------------------

    function initializeApp() {
        console.log("🚀 بدء تشغيل نبض المدينة - الإصدار 10.1 (مُصحح)");
        initializeTheme();
        populateServiceSelectors();
        populateProfileSelector();
        initializeMap();
        initializeEventListeners();
        if (!decodeStateFromURL()) {
            loadSettings();
        }
        setTimeout(() => {
            UI.appLoader.classList.add('fade-out');
            setTimeout(() => UI.appLoader.classList.add('hidden'), 500);
        }, 1000);
    }

    function initializeMap() {
        AppState.map = L.map(UI.mapContainer, { zoomControl: false, contextmenu: true }).setView(CONFIG.MAP.initialCoords, CONFIG.MAP.initialZoom);
        L.control.zoom({ position: 'bottomleft' }).addTo(AppState.map);
        L.tileLayer(CONFIG.MAP.tileLayerURL, { attribution: CONFIG.MAP.tileLayerAttribution, maxZoom: CONFIG.MAP.maxZoom }).addTo(AppState.map);
        AppState.analysisAreaLayer.addTo(AppState.map);
        AppState.finderResultsLayer.addTo(AppState.map);
        AppState.resultsMarkersLayer.addTo(AppState.map);
        AppState.previewMarkersLayer.addTo(AppState.map);
        AppState.routeLayer.addTo(AppState.map);
    }

    function populateServiceSelectors() {
        let allServicesHtml = '';
        for (const category in CONFIG.SERVICES) {
            let groupHtml = `<optgroup label="${CONFIG.SERVICES[category].name}">`;
            for (const serviceKey in CONFIG.SERVICES[category].services) {
                const service = CONFIG.SERVICES[category].services[serviceKey];
                const option = `<option value="${serviceKey}">${service.name}</option>`;
                groupHtml += option;
            }
            groupHtml += '</optgroup>';
            allServicesHtml += groupHtml;
        }
        UI.serviceSelect.innerHTML = allServicesHtml;
        UI.heatmapServiceSelect.innerHTML = allServicesHtml;
        UI.exploreServiceSelect.innerHTML = allServicesHtml;
        UI.demandServiceSelect.innerHTML = allServicesHtml;
        UI.supplyServiceSelect.innerHTML = allServicesHtml;
    }
    
    function getServicesAsFlatList() {
        const options = [];
        for (const categoryKey in CONFIG.SERVICES) {
            const category = CONFIG.SERVICES[categoryKey];
            for (const serviceKey in category.services) {
                options.push({ key: serviceKey, name: category.services[serviceKey].name, group: category.name });
            }
        }
        return options;
    }

    function populateProfileSelector() {
        let profileHtml = '';
        for (const profileKey in CONFIG.PROFILES) {
            profileHtml += `<option value="${profileKey}">${CONFIG.PROFILES[profileKey].name}</option>`;
        }
        UI.profileSelect.innerHTML = profileHtml;
    }

    function initializeEventListeners() {
        UI.radiusSlider.addEventListener('input', e => UI.radiusValueSpan.textContent = e.target.value);
        UI.timeSlider.addEventListener('input', e => UI.timeValueSpan.textContent = e.target.value);
        UI.analyzeBtn.addEventListener('click', runAnalysis);
        UI.clearBtn.addEventListener('click', () => {
            history.pushState("", document.title, window.location.pathname);
            clearAllAnalysis();
        });
        UI.geolocationBtn.addEventListener('click', locateUser);
        UI.themeToggleBtn.addEventListener('click', toggleTheme);
        UI.profileSelect.addEventListener('change', handleProfileChange);
        UI.shareBtn.addEventListener('click', encodeStateToURL);
        UI.printReportBtn.addEventListener('click', generatePdfReport);
        UI.exportCsvBtn.addEventListener('click', exportResultsToCSV);
        UI.exportGeoJsonBtn.addEventListener('click', exportResultsToGeoJSON);
        UI.exportKmlBtn.addEventListener('click', exportResultsToKML);
        UI.basePriceInput.addEventListener('input', calculateRealEstateIndex);
        UI.exploreServiceSelect.addEventListener('change', () => runExploreAnalysis(true));
        UI.addCriterionBtn.addEventListener('click', addFinderCriterion);

        AppState.map.on('click', handleMapClick);
        AppState.map.on('contextmenu', (e) => {
            AppState.contextMenuLatLng = e.latlng;
            UI.customContextMenu.style.left = `${e.containerPoint.x}px`;
            UI.customContextMenu.style.top = `${e.containerPoint.y}px`;
            UI.customContextMenu.classList.remove('hidden');
        });
        
        UI.contextMenuStreetView.addEventListener('click', () => {
             const url = `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${AppState.contextMenuLatLng.lat},${AppState.contextMenuLatLng.lng}`;
             window.open(url, '_blank');
             UI.customContextMenu.classList.add('hidden');
        });

        UI.contextMenuNabdVision.addEventListener('click', () => {
            if (AppState.contextMenuLatLng) {
                analyzeWithNabdVision(AppState.contextMenuLatLng);
            }
            UI.customContextMenu.classList.add('hidden');
        });
        
        AppState.map.on('moveend zoomend', () => {
            if (['heatmap', 'opportunity'].includes(AppState.mainMode) && AppState.heatmapLayer) runAnalysis();
            if (AppState.mainMode === 'explore') {
                clearTimeout(AppState.exploreTimeout);
                AppState.exploreTimeout = setTimeout(() => runExploreAnalysis(false), 1000);
            }
        });

        UI.mainModeBtns.forEach(btn => btn.addEventListener('click', switchMainMode));
        UI.analysisModeBtns.forEach(btn => btn.addEventListener('click', switchAnalysisMode));
        UI.travelModeBtns.forEach(btn => btn.addEventListener('click', switchTravelMode));
        UI.locationSearchInput.addEventListener('keyup', handleGeocodeSearch);
        UI.sidebarToggleBtn.addEventListener('click', toggleSidebar);
        
        document.addEventListener('click', (e) => {
            if (!UI.locationSearchInput.contains(e.target) && !UI.searchResultsList.contains(e.target)) {
                UI.searchResultsList.classList.add('hidden');
                AppState.previewMarkersLayer.clearLayers();
            }
            if (!UI.customContextMenu.contains(e.target)) {
                UI.customContextMenu.classList.add('hidden');
            }
        });

        UI.aiAssistantBtn.addEventListener('click', () => toggleAIAssistant(true));
        UI.aiCloseBtn.addEventListener('click', () => toggleAIAssistant(false));
        UI.aiOverlay.addEventListener('click', (e) => {
            if (e.target === UI.aiOverlay) toggleAIAssistant(false);
        });
        UI.aiSendBtn.addEventListener('click', handleAISend);
        UI.aiInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                handleAISend();
            }
        });
        UI.aiSuggestions.addEventListener('click', (e) => {
            if (e.target.classList.contains('suggestion-chip')) {
                UI.aiInput.value = e.target.textContent;
                handleAISend();
            }
        });

        UI.nabdVisionCloseBtn.addEventListener('click', () => UI.nabdVisionModal.classList.add('hidden'));
        UI.nabdVisionModal.addEventListener('click', (e) => {
            if (e.target === UI.nabdVisionModal) UI.nabdVisionModal.classList.add('hidden');
        });
    }
    // #endregion

    // ---------------------------------------------------------------------------------
    // #region 3. إدارة الحالة والتفاعل مع المستخدم
    // ---------------------------------------------------------------------------------

    function switchMainMode(e) {
        AppState.mainMode = e.currentTarget.dataset.mainMode;
        UI.mainModeBtns.forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        clearAllAnalysis();
        updateUIVisibility();
    }

    function updateUIVisibility() {
        const mode = AppState.mainMode;
        UI.analysisControls.classList.toggle('hidden', !['analyze', 'compare'].includes(mode));
        UI.exploreControls.classList.toggle('hidden', mode !== 'explore');
        UI.heatmapControls.classList.toggle('hidden', mode !== 'heatmap');
        UI.finderControls.classList.toggle('hidden', mode !== 'finder');
        UI.opportunityControls.classList.toggle('hidden', mode !== 'opportunity');

        UI.singleAnalysisResults.classList.toggle('hidden', mode === 'compare');
        UI.comparisonResults.classList.toggle('hidden', mode !== 'compare');
        UI.analyzeBtn.classList.toggle('hidden', mode === 'explore');
        
        const analyzeBtnTextMap = {
            'analyze': '<i class="fa-solid fa-rocket"></i> ابدأ التحليل',
            'compare': '<i class="fa-solid fa-rocket"></i> ابدأ المقارنة',
            'finder': '<i class="fa-solid fa-search"></i> ابحث عن مناطق',
            'heatmap': '<i class="fa-solid fa-fire"></i> عرض الخريطة',
            'opportunity': '<i class="fa-solid fa-lightbulb"></i> اكتشف الفرص',
        };
        UI.analyzeBtn.innerHTML = analyzeBtnTextMap[mode] || analyzeBtnTextMap['analyze'];
        
        UI.resultsTitle.textContent = 'النتائج التفصيلية';
        if (mode === 'explore') UI.resultsTitle.textContent = 'خدمات تم العثور عليها';
        if (mode === 'finder') UI.resultsTitle.textContent = 'المناطق المطابقة';
        if (mode === 'opportunity') UI.resultsTitle.textContent = 'خريطة الفرص';

        if (mode === 'explore') {
            UI.resultsList.innerHTML = '<p class="placeholder">اختر خدمة من الأعلى لعرضها...</p>';
            runExploreAnalysis(true);
        } else if (mode === 'finder') {
            if(UI.finderCriteriaList.children.length === 0) addFinderCriterion();
            UI.resultsList.innerHTML = '<p class="placeholder">حدد شروطك في الأعلى ثم اضغط على زر البحث.</p>';
        } else if (mode === 'opportunity') {
            UI.resultsList.innerHTML = '<p class="placeholder">حدد مؤشرات الطلب والعرض ثم اضغط على زر "اكتشف الفرص".<br><small>المناطق الحمراء تشير إلى فرصة عالية (طلب عالٍ وعرض منخفض).</small></p>';
        } else if (mode === 'analyze') {
            UI.resultsTitle.textContent = 'النتائج';
            UI.resultsList.innerHTML = '<p class="placeholder">حدد نقطة على الخريطة لبدء التحليل.</p>';
        }
        
        UI.analyzeBtn.disabled = !['heatmap', 'finder', 'opportunity'].includes(mode) && AppState.centerMarkers.length === 0;
        if(['finder', 'opportunity'].includes(mode)) UI.analyzeBtn.disabled = false;
    }

    function handleMapClick(e) {
        UI.customContextMenu.classList.add('hidden');
        AppState.previewMarkersLayer.clearLayers();
        UI.searchResultsList.classList.add('hidden');
        if (['heatmap', 'explore', 'finder', 'opportunity'].includes(AppState.mainMode)) return;

        if (AppState.mainMode === 'compare') {
            if (AppState.centerMarkers.length < 2) {
                const markerId = AppState.centerMarkers.length === 0 ? 'A' : 'B';
                setCenterMarker(e.latlng, markerId);
                UI.comparisonPrompt.textContent = AppState.centerMarkers.length === 1 ? 'حدد نقطة ثانية (ب) على الخريطة...' : '';
                if (AppState.centerMarkers.length === 2) {
                    UI.analyzeBtn.disabled = false;
                    UI.comparisonPrompt.classList.add('hidden');
                }
            }
        } else {
            setCenterMarker(e.latlng);
            UI.analyzeBtn.disabled = false;
        }
        if (window.innerWidth <= 768 && !UI.sidebar.classList.contains('open')) {
            toggleSidebar();
        }
    }

    function setCenterMarker(latlng, id = null) {
        const isCompare = AppState.mainMode === 'compare';
        let iconHtml = '<i class="fa-solid fa-location-dot"></i>';
        let iconClass = 'custom-marker-icon user-marker-icon';
        if (isCompare) {
            iconHtml = `<b>${id}</b>`;
            iconClass = `custom-marker-icon marker-${id.toLowerCase()}-icon`;
        }
        const icon = L.divIcon({ html: iconHtml, className: iconClass, iconSize: [35, 35] });
        if (!isCompare) {
            if (AppState.centerMarkers.length > 0) {
                AppState.centerMarkers[0].setLatLng(latlng);
            } else {
                const marker = L.marker(latlng, { draggable: true, icon }).addTo(AppState.map);
                marker.on('dragend', (e) => setCenterMarker(e.target.getLatLng()));
                AppState.centerMarkers.push(marker);
            }
        } else {
            if (AppState.centerMarkers.length < 2) {
                const marker = L.marker(latlng, { draggable: false, icon }).addTo(AppState.map);
                marker.markerId = id;
                AppState.centerMarkers.push(marker);
            }
        }
    }

    function locateUser() {
        setLoadingState(true, 'جاري تحديد موقعك...');
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const userLatLng = { lat: position.coords.latitude, lng: position.coords.longitude };
                AppState.map.setView(userLatLng, 15);
                 if (!['explore', 'finder', 'heatmap', 'opportunity'].includes(AppState.mainMode)) {
                    handleMapClick({ latlng: userLatLng });
                }
                setLoadingState(false);
            },
            () => {
                showToast("لا يمكن الوصول إلى موقعك. يرجى تفعيل خدمات الموقع.", true);
                setLoadingState(false);
            }
        );
    }

    function toggleSidebar() {
        UI.sidebar.classList.toggle('open');
        document.body.classList.toggle('sidebar-is-open');
        setTimeout(() => AppState.map?.invalidateSize(), 400);
    }
    
    function addFinderCriterion() {
        const criterionId = Date.now();
        const criterionDiv = document.createElement('div');
        criterionDiv.className = 'finder-criterion';
        criterionDiv.id = `criterion-${criterionId}`;

        const serviceOptions = getServicesAsFlatList().map(s => `<option value="${s.key}">${s.name}</option>`).join('');
        
        criterionDiv.innerHTML = `
            <div class="criterion-row">
                <select class="criterion-service">${serviceOptions}</select>
                <button class="remove-criterion-btn" title="إزالة الشرط"><i class="fa-solid fa-trash-can"></i></button>
            </div>
            <div class="criterion-row">
                <span>ضمن مسافة</span>
                <input type="number" class="criterion-distance" value="500" step="100" min="100">
                <span>متر</span>
            </div>
        `;
        
        UI.finderCriteriaList.appendChild(criterionDiv);
        criterionDiv.querySelector('.remove-criterion-btn').addEventListener('click', () => {
            criterionDiv.remove();
        });
    }

    async function fetchGeocodeResults(query) {
        try {
            const { lat, lng } = AppState.map.getCenter();
            const response = await fetch(`${CONFIG.GEOCODE_API_URL}?text=${encodeURIComponent(query)}&lat=${lat}&lon=${lng}`);
            if (!response.ok) throw new Error('Geocoding service failed.');
            const data = await response.json();
            displayGeocodeResults(data.features);
        } catch (error) {
            console.error('Geocoding Error:', error);
            UI.searchResultsList.innerHTML = `<div class="search-result-item">خطأ في البحث</div>`;
            UI.searchResultsList.classList.remove('hidden');
        }
    }

    function handleGeocodeSearch(e) {
        clearTimeout(AppState.geocodeTimeout);
        const query = e.target.value;
        if (query.length < 3) {
            UI.searchResultsList.classList.add('hidden');
            AppState.previewMarkersLayer.clearLayers();
            return;
        }
        AppState.geocodeTimeout = setTimeout(() => fetchGeocodeResults(query), 500);
    }

    function displayGeocodeResults(features) {
        UI.searchResultsList.innerHTML = '';
        AppState.previewMarkersLayer.clearLayers();
        if (features.length === 0) {
            UI.searchResultsList.classList.add('hidden');
            return;
        }
        const bounds = [];
        features.slice(0, 5).forEach((feature, index) => {
            const [lng, lat] = feature.geometry.coordinates;
            const latlng = { lat, lng };
            bounds.push(latlng);
            const previewIcon = L.divIcon({ html: `<span>${index + 1}</span>`, className: 'custom-marker-icon preview-marker-icon', iconSize: [30, 30] });
            const marker = L.marker(latlng, { icon: previewIcon, zIndexOffset: 500 }).addTo(AppState.previewMarkersLayer);
            marker.on('click', () => selectSearchResult(latlng, feature.properties.label));
            const item = document.createElement('div');
            item.className = 'search-result-item';
            item.innerHTML = `<b>${index + 1}.</b> ${feature.properties.label}`;
            item.onclick = () => selectSearchResult(latlng, feature.properties.label);
            item.onmouseover = () => marker.setZIndexOffset(1000);
            item.onmouseout = () => marker.setZIndexOffset(500);
            UI.searchResultsList.appendChild(item);
        });
        UI.searchResultsList.classList.remove('hidden');
        if (bounds.length > 0) AppState.map.fitBounds(L.latLngBounds(bounds), { padding: [50, 50] });
    }

    function selectSearchResult(latlng, label) {
        AppState.map.setView(latlng, 16);
        if (!['explore', 'finder', 'heatmap', 'opportunity'].includes(AppState.mainMode)) {
            handleMapClick({ latlng });
        }
        UI.locationSearchInput.value = label;
        UI.searchResultsList.classList.add('hidden');
        AppState.previewMarkersLayer.clearLayers();
        if (window.innerWidth <= 768 && UI.sidebar.classList.contains('open')) {
            toggleSidebar();
        }
    }

    function switchAnalysisMode(e) {
        AppState.analysisMode = e.currentTarget.dataset.mode;
        UI.analysisModeBtns.forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
        const isRadius = AppState.analysisMode === 'radius';
        UI.radiusControls.classList.toggle('hidden', !isRadius);
        UI.isochroneControls.classList.toggle('hidden', isRadius);
    }

    function switchTravelMode(e) {
        AppState.travelMode = e.currentTarget.dataset.travel;
        UI.travelModeBtns.forEach(b => b.classList.remove('active'));
        e.currentTarget.classList.add('active');
    }

    function handleProfileChange(e) {
        const profileKey = e.target.value;
        if (profileKey === 'default') return;
        const selectedServices = CONFIG.PROFILES[profileKey].services;
        Array.from(UI.serviceSelect.options).forEach(option => {
            option.selected = selectedServices.includes(option.value);
        });
    }
    // #endregion
    
    // ---------------------------------------------------------------------------------
    // #region 4. منطق المساعد الذكي "نبض"
    // ---------------------------------------------------------------------------------
    
    function toggleAIAssistant(show) {
        UI.aiOverlay.classList.toggle('hidden', !show);
        UI.aiAssistantContainer.classList.toggle('visible', show);
        if (show) {
            UI.aiInput.focus();
            if (UI.aiChatWindow.children.length === 0) {
                 addMessageToAIChat("مرحباً بك! أنا 'نبض'، مساعدك الذكي. اسألني أي شيء عن التحليل الحضري في مصر، مثل 'ما هو أفضل حي للسكن في القاهرة الجديدة؟' أو 'قارن بين الزمالك والمعادي'.", 'bot');
            }
        }
    }

    async function handleAISend() {
        const query = UI.aiInput.value.trim();
        if (!query) return;
        
        addMessageToAIChat(query, 'user');
        UI.aiInput.value = '';
        UI.aiInput.style.height = 'auto';
        UI.aiSendBtn.disabled = true;

        addMessageToAIChat(" أفكر...", 'bot-thinking');

        try {
            const response = await fetch(CONFIG.AI_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prompt: query })
            });

            const thinkingMessage = UI.aiChatWindow.querySelector('.bot-thinking');
            if (thinkingMessage) thinkingMessage.remove();

            if (!response.ok) {
                throw new Error('فشل الاتصال بالنموذج الذكي.');
            }

            const data = await response.json();
            addMessageToAIChat(data.reply, 'bot');

        } catch (error) {
            const thinkingMessage = UI.aiChatWindow.querySelector('.bot-thinking');
            if (thinkingMessage) thinkingMessage.remove();
            addMessageToAIChat("عذراً، حدث خطأ أثناء محاولة الحصول على إجابة. الرجاء المحاولة مرة أخرى.", 'bot');
            console.error("AI Error:", error);
        } finally {
            UI.aiSendBtn.disabled = false;
        }
    }

    function addMessageToAIChat(message, sender) {
        const messageDiv = document.createElement('div');
        messageDiv.className = `chat-message ${sender}`;
        const linkifiedMessage = message.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank">$1</a>');
        messageDiv.innerHTML = linkifiedMessage;
        UI.aiChatWindow.appendChild(messageDiv);
        UI.aiChatWindow.scrollTop = UI.aiChatWindow.scrollHeight;
    }

    // #endregion

    // ---------------------------------------------------------------------------------
    // #region 5. محرك التحليل الرئيسي
    // ---------------------------------------------------------------------------------
    
    async function runAnalysis() {
        clearPreviousAnalysis();
        setLoadingState(true);
        try {
            switch (AppState.mainMode) {
                case 'analyze': await runSinglePointAnalysis(); break;
                case 'compare': await runComparisonAnalysis(); break;
                case 'heatmap': await runHeatmapAnalysis(); break;
                case 'explore': await runExploreAnalysis(true); break;
                case 'finder': await runFinderAnalysis(); break;
                case 'opportunity': await runOpportunityAnalysis(); break;
            }
        } catch (error) {
            console.error("Analysis Error:", error);
            showErrorState(true, error.message || "فشل التحليل.");
        } finally {
            setLoadingState(false);
        }
    }

    async function runSinglePointAnalysis() {
        if (AppState.centerMarkers.length === 0) throw new Error("يرجى تحديد نقطة على الخريطة.");
        UI.resultsList.innerHTML = '';
        showSkeletonLoader();
        const centerPoint = AppState.centerMarkers[0].getLatLng();
        
        // 🛠️ إصلاح 10.1: تمت إعادة إضافة هذا السطر الضروري الذي كان مفقوداً
        const selectedServices = getSelectedServices(UI.serviceSelect);

        if (selectedServices.length === 0) throw new Error("يرجى اختيار خدمة واحدة على الأقل.");
        
        const analysisResult = await getAnalysisForPoint(centerPoint, selectedServices);
        AppState.currentAnalysis = { type: 'single', ...analysisResult };

        displayInteractiveDashboard(analysisResult);
        
        displayGroupedResults(analysisResult.rawResults, centerPoint);
        UI.realEstateModule.classList.remove('hidden');
        calculateRealEstateIndex();

        getPredictiveScore(analysisResult);
    }
    
    async function runComparisonAnalysis() {
        if (AppState.centerMarkers.length < 2) throw new Error("يرجى تحديد موقعين للمقارنة.");
        const selectedServices = getSelectedServices(UI.serviceSelect);
        if (selectedServices.length === 0) throw new Error("يرجى اختيار خدمة واحدة على الأقل.");
        UI.comparisonPrompt.classList.add('hidden');
        const [resultA, resultB] = await Promise.all([
            getAnalysisForPoint(AppState.centerMarkers[0].getLatLng(), selectedServices),
            getAnalysisForPoint(AppState.centerMarkers[1].getLatLng(), selectedServices)
        ]);
        AppState.currentAnalysis = { type: 'compare', resultA, resultB };
        displayComparisonScoreCard(resultA, UI.scoreCardA, 'scoreChartA', UI.scoreChartCanvasA, UI.environmentScoreCardA);
        displayComparisonScoreCard(resultB, UI.scoreCardB, 'scoreChartB', UI.scoreChartCanvasB, UI.environmentScoreCardB);
    }
    
    async function runExploreAnalysis(forceClear = false) {
        if (forceClear) {
            AppState.resultsMarkersLayer.clearLayers();
            UI.resultsList.innerHTML = '';
        }
        const selectedServices = getSelectedServices(UI.exploreServiceSelect);
        if (selectedServices.length === 0) {
            AppState.resultsMarkersLayer.clearLayers();
            UI.resultsList.innerHTML = '<p class="placeholder">اختر خدمة من الأعلى لعرضها...</p>';
            return;
        }
        setLoadingState(true, "جاري استكشاف الخدمات...");
        try {
            const data = await fetchServicesInBounds(selectedServices);
            AppState.resultsMarkersLayer.clearLayers();
            UI.resultsList.innerHTML = '';
            const results = data.elements.map(r => processResult(r));
            if (results.length === 0) {
                UI.resultsList.innerHTML = '<p class="placeholder">لم يتم العثور على الخدمات المحددة في هذه المنطقة.</p>';
                return;
            }
            AppState.currentAnalysis = { type: 'explore', rawResults: results };
            const fragment = document.createDocumentFragment();
            results.forEach(result => {
                const serviceInfo = findServiceInfoByTags(result.tags);
                if(serviceInfo) {
                    addResultMarkerToMap(result, serviceInfo);
                    fragment.appendChild(createResultItemElement(result, serviceInfo, false));
                }
            });
            UI.resultsList.appendChild(fragment);
            UI.actionsButtonsGroup.classList.remove('hidden');

        } catch (error) {
            console.error("Explore Error:", error);
            showErrorState(true, "فشل استكشاف الخدمات.");
        } finally {
            setLoadingState(false);
        }
    }

    async function runHeatmapAnalysis(customGradient = null, customData = null) {
        if (AppState.heatmapLayer) AppState.map.removeLayer(AppState.heatmapLayer);
        let points;
        let serviceName = '';
        if (customData) {
            points = customData;
        } else {
            const serviceKey = UI.heatmapServiceSelect.value;
            if (!serviceKey) throw new Error("يرجى اختيار خدمة لعرض الخريطة الحرارية.");
            const { service: serviceInfo } = findServiceInfoByKey(serviceKey);
            serviceName = serviceInfo.name;
            const data = await fetchServicesInBounds([serviceInfo]);
            points = data.elements.map(el => [el.lat || el.center?.lat, el.lon || el.center?.lon, 0.5]).filter(p => p[0] && p[1]);
        }
        
        if (points.length === 0) {
            showToast(`لم يتم العثور على أي ${serviceName} في هذه المنطقة.`, true);
            return;
        }
        const gradient = customGradient || { 0.2: 'blue', 0.4: 'lime', 0.6: 'yellow', 0.9: 'red' };
        AppState.heatmapLayer = L.heatLayer(points, { radius: 25, blur: 15, maxZoom: 17, gradient }).addTo(AppState.map);
    }
    
    async function runOpportunityAnalysis() {
        const demandServices = getSelectedServices(UI.demandServiceSelect);
        const supplyServices = getSelectedServices(UI.supplyServiceSelect);

        if (demandServices.length === 0 || supplyServices.length === 0) {
            throw new Error("يجب تحديد مؤشرات الطلب والعرض معاً.");
        }
        setLoadingState(true, "جاري تحليل فرص الاستثمار...");
        
        try {
            const [demandData, supplyData] = await Promise.all([
                fetchServicesInBounds(demandServices),
                fetchServicesInBounds(supplyServices)
            ]);

            const demandPoints = demandData.elements.map(el => [el.lat || el.center?.lat, el.lon || el.center?.lon, 0.8]).filter(p => p[0] && p[1]);
            const supplyPoints = supplyData.elements.map(el => [el.lat || el.center?.lat, el.lon || el.center?.lon, -1.0]).filter(p => p[0] && p[1]);

            if (demandPoints.length === 0) {
                showToast("لم يتم العثور على أي من مؤشرات الطلب في المنطقة الحالية.", true);
                return;
            }
            
            const combinedPoints = demandPoints.concat(supplyPoints);
            const gradient = { 0.0: 'rgba(0,0,255,0.5)', 0.5: 'rgba(0,255,0,0.5)', 0.7: 'rgba(255,255,0,0.6)', 1.0: 'rgba(255,0,0,0.7)' };

            runHeatmapAnalysis(gradient, combinedPoints);
            UI.resultsList.innerHTML = `<div class="placeholder" style="border-color: var(--opportunity-color);">تم إنشاء خريطة الفرص.<br><small><b>الأحمر:</b> فرصة عالية (طلب مرتفع، عرض منخفض)<br><b>الأزرق:</b> فرصة منخفضة (عرض مرتفع، طلب منخفض)</small></div>`;

        } catch (error) {
             console.error("Opportunity Finder Error:", error);
             showErrorState(true, "فشل تحليل الفرص. قد تكون هناك مشكلة في الاتصال بالخادم.");
        } finally {
             setLoadingState(false);
        }
    }

    async function runFinderAnalysis() {
        const criteria = Array.from(UI.finderCriteriaList.children).map(c => ({
            serviceKey: c.querySelector('.criterion-service').value,
            distance: parseInt(c.querySelector('.criterion-distance').value, 10)
        }));
        if (criteria.length === 0) throw new Error("يرجى إضافة شرط واحد على الأقل.");
        setLoadingState(true, "جاري حساب المناطق المثالية...");
        try {
            const mapBounds = AppState.map.getBounds();
            const searchBbox = [mapBounds.getWest(), mapBounds.getSouth(), mapBounds.getEast(), mapBounds.getNorth()];
            const promises = criteria.map(async (criterion) => {
                const { service } = findServiceInfoByKey(criterion.serviceKey);
                const query = buildOverpassQuery(searchBbox, service.tags, service.isPolygon);
                const data = await fetchOverpassData(query);
                const points = data.elements.map(el => turf.point([el.lon || el.center?.lon, el.lat || el.center?.lat])).filter(p => p.geometry.coordinates[0]);
                if (points.length === 0) return null;
                const buffers = points.map(p => turf.buffer(p, criterion.distance, { units: 'meters' }));
                return turf.union(...buffers);
            });
            const zones = await Promise.all(promises);
            const validZones = zones.filter(Boolean);
            if (validZones.length < criteria.length) {
                UI.resultsList.innerHTML = '<p class="placeholder">لم يتم العثور على مناطق تحقق جميع الشروط. حاول تقليل الشروط أو توسيع نطاق الخريطة.</p>';
                return;
            }
            const finalZone = validZones.reduce((acc, currentZone) => turf.intersect(acc, currentZone));
            if (!finalZone || finalZone.geometry.coordinates.length === 0) {
                 UI.resultsList.innerHTML = '<p class="placeholder">لا توجد مناطق متقاطعة تحقق جميع الشروط.</p>';
                 return;
            }
            AppState.currentAnalysis = { type: 'finder', resultsGeoJSON: finalZone };
            AppState.finderResultsLayer.clearLayers();
            AppState.finderResultsLayer.addLayer(L.geoJSON(finalZone, { style: { color: 'var(--finder-result-border)', weight: 2, opacity: 0.8, fillOpacity: 0.5, dashArray: '5, 5' } }));
            UI.resultsList.innerHTML = `<div class="placeholder" style="border-color: var(--finder-result-border);">تم العثور على مناطق مطابقة! تم تظليلها على الخريطة باللون الأخضر.</div>`;
            UI.actionsButtonsGroup.classList.remove('hidden');

        } catch (error) {
             console.error("Finder Error:", error);
             showErrorState(true, "فشل البحث الذكي. قد تكون هناك مشكلة في الاتصال بالخادم.");
        } finally {
             setLoadingState(false);
        }
    }

    function clearAllAnalysis() {
        clearPreviousAnalysis();
        AppState.centerMarkers.forEach(m => AppState.map.removeLayer(m));
        AppState.centerMarkers = [];
        if (AppState.heatmapLayer) {
            AppState.map.removeLayer(AppState.heatmapLayer);
            AppState.heatmapLayer = null;
        }
        UI.finderCriteriaList.innerHTML = '';
        UI.resultsList.innerHTML = '<p class="placeholder">ابدأ باختيار وضع للتحليل.</p>';
        UI.reportTitle.classList.add('hidden');
        updateUIVisibility();
    }
    
    function clearPreviousAnalysis() {
        AppState.analysisAreaLayer.clearLayers();
        AppState.resultsMarkersLayer.clearLayers();
        AppState.previewMarkersLayer.clearLayers();
        AppState.finderResultsLayer.clearLayers();
        AppState.routeLayer.clearLayers();
        UI.resultsList.innerHTML = '';
        UI.actionsButtonsGroup.classList.add('hidden');
        UI.dashboardContainer.classList.add('hidden');
        UI.predictiveScoreContainer.classList.add('hidden');
        UI.realEstateModule.classList.add('hidden');
        UI.basePriceInput.value = '';
        UI.realEstateOutput.innerHTML = '';
        UI.reportTitle.classList.add('hidden');
        showErrorState(false);
        AppState.currentAnalysis = {};
    }
    // #endregion

    // ---------------------------------------------------------------------------------
    // #region 6. حساب المؤشر والبيانات
    // ---------------------------------------------------------------------------------

    async function getAnalysisForPoint(centerPoint, services) {
        const analysisPolygon = await getAnalysisPolygon(centerPoint);
        if (!analysisPolygon) throw new Error("لا يمكن إنشاء منطقة التحليل.");
        AppState.analysisAreaLayer.clearLayers();
        AppState.analysisAreaLayer.addLayer(L.geoJSON(analysisPolygon, { style: { color: '#3498db', weight: 2, opacity: 0.6, fillOpacity: 0.1 } }));
        
        const searchBbox = turf.bbox(analysisPolygon);
        const pointServices = services.filter(s => !s.isPolygon);
        const polygonServices = services.filter(s => s.isPolygon);

        const [pointsData, polygonsData] = await Promise.all([
            fetchOverpassData(buildOverpassQuery(searchBbox, pointServices.flatMap(s => s.tags), false)),
            fetchOverpassData(buildOverpassQuery(searchBbox, polygonServices.flatMap(s => s.tags), true))
        ]);

        const allResultsInPolygon = filterResultsInPolygon(pointsData.elements, analysisPolygon).map(r => processResult(r, centerPoint));
        
        let greenSpaceRatio = 0;
        const totalAnalysisArea = turf.area(analysisPolygon);
        if (totalAnalysisArea > 0) {
            const greenPolygons = polygonsData.elements.map(el => turf.geomFromGeoJSON(el.geometry)).filter(Boolean);
            if (greenPolygons.length > 0) {
                const clippedGreens = greenPolygons.map(poly => turf.intersect(analysisPolygon, poly)).filter(Boolean);
                const totalGreenArea = clippedGreens.reduce((sum, poly) => sum + turf.area(poly), 0);
                greenSpaceRatio = (totalGreenArea / totalAnalysisArea) * 100;
            }
        }

        const categoryScores = {};
        const rawResultsByCategory = {};

        for (const category in CONFIG.SERVICES) {
            categoryScores[category] = { availability: 0, accessibility: 0, variety: 0, finalScore: 0, foundServices: new Set() };
            rawResultsByCategory[category] = {};
        }

        services.forEach(service => {
            if (service.isPolygon) return;
            const serviceResults = allResultsInPolygon.filter(r => service.tags.some(tag => {
                const [key, value] = tag.split('=');
                return r.tags[key] === value;
            }));
            rawResultsByCategory[service.category] = rawResultsByCategory[service.category] || {};
            rawResultsByCategory[service.category][service.key] = serviceResults;
            if (serviceResults.length > 0) {
                categoryScores[service.category].foundServices.add(service.key);
                const availabilityScore = Math.min(serviceResults.length / 5, 1) * 100;
                categoryScores[service.category].availability += availabilityScore * service.weight;
                const closest = Math.min(...serviceResults.map(r => r.distance));
                const maxDistance = AppState.analysisMode === 'radius' ? parseFloat(UI.radiusSlider.value) * 1000 : 5000; // use meters for consistency
                const distanceScore = Math.max(0, (maxDistance - (closest*1000)) / maxDistance) * 100;
                categoryScores[service.category].accessibility += distanceScore * service.weight;
            }
        });

        let totalScore = 0;
        let totalCategoriesCount = 0;
        const radarChartData = { labels: [], datasets: [{ label: 'مؤشر الفئة', data: [], backgroundColor: 'rgba(52, 152, 219, 0.2)', borderColor: '#3498db', pointBackgroundColor: '#3498db' }] };
        
        for (const category in CONFIG.SERVICES) {
            const servicesInCategory = services.filter(s => s.category === category);
            if (servicesInCategory.length === 0) continue;

            if (category === 'environment') {
                const envScore = Math.min(100, greenSpaceRatio * 5);
                totalScore += envScore;
                totalCategoriesCount++;
                radarChartData.labels.push(CONFIG.SERVICES[category].name);
                radarChartData.datasets[0].data.push(envScore.toFixed(0));
                continue;
            }

            const totalWeight = servicesInCategory.reduce((sum, s) => sum + s.weight, 0);
            if (totalWeight === 0) continue;

            const avgAvailability = categoryScores[category].availability / totalWeight;
            const avgAccessibility = categoryScores[category].accessibility / totalWeight;
            const varietyScore = (categoryScores[category].foundServices.size / servicesInCategory.length) * 100;
            const finalCategoryScore = (avgAvailability * 0.4) + (avgAccessibility * 0.4) + (varietyScore * 0.2);
            
            totalScore += finalCategoryScore;
            totalCategoriesCount++;
            radarChartData.labels.push(CONFIG.SERVICES[category].name);
            radarChartData.datasets[0].data.push(finalCategoryScore.toFixed(0));
        }

        const finalScore = totalCategoriesCount > 0 ? (totalScore / totalCategoriesCount).toFixed(0) : 0;
        
        // 🛠️ إصلاح 10.1: إضافة الخدمات إلى الكائن المُرجع لتشغيل التحليل التنبؤي
        return { 
            score: finalScore, 
            radarChartData: radarChartData, 
            rawResults: rawResultsByCategory, 
            greenSpaceRatio: greenSpaceRatio.toFixed(2),
            services: services 
        };
    }
    
    async function getPredictiveScore(analysisResult) {
        UI.predictiveScoreContainer.classList.remove('hidden');
        UI.predictiveScoreValue.textContent = '...';
        UI.predictiveScoreJustification.textContent = 'الذكاء الاصطناعي يحلل المستقبل...';
        try {
             const response = await fetch(CONFIG.AI_PREDICT_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ analysis: analysisResult })
            });
            if (!response.ok) throw new Error('Prediction API failed');
            const data = await response.json();

            UI.predictiveScoreValue.textContent = data.score;
            UI.predictiveScoreJustification.textContent = data.justification;

        } catch(error) {
            console.error("Predictive analysis failed:", error);
            UI.predictiveScoreValue.textContent = 'خطأ';
            UI.predictiveScoreJustification.textContent = 'فشل الحصول على التنبؤ.';
        }
    }

    async function getAnalysisPolygon(centerPoint) {
        if (AppState.analysisMode === 'radius') {
            const radius = parseFloat(UI.radiusSlider.value);
            return turf.buffer(turf.point([centerPoint.lng, centerPoint.lat]), radius, { units: 'kilometers' });
        } else {
            const time = parseFloat(UI.timeSlider.value);
            return (await fetchIsochroneData(centerPoint, time, AppState.travelMode)).features[0];
        }
    }

    function getSelectedServices(selectElement) {
        return Array.from(selectElement.selectedOptions).map(opt => {
            const { service, category } = findServiceInfoByKey(opt.value);
            return { ...service, key: opt.value, category: category };
        });
    }

    function findServiceInfoByKey(key) {
        for (const cKey in CONFIG.SERVICES) {
            if (CONFIG.SERVICES[cKey].services[key]) {
                return { service: CONFIG.SERVICES[cKey].services[key], category: cKey };
            }
        }
        return { service: null, category: null };
    }
    
    function findServiceInfoByTags(tags) {
        for (const cKey in CONFIG.SERVICES) {
            for (const sKey in CONFIG.SERVICES[cKey].services) {
                const service = CONFIG.SERVICES[cKey].services[sKey];
                if (service.tags.some(tag => {
                    const [key, value] = tag.split('=');
                    return tags[key] === value;
                })) {
                    return { service: CONFIG.SERVICES[cKey].services[sKey], key: sKey, category: cKey };
                }
            }
        }
        return null;
    }

    function processResult(result, centerPoint = null) {
        const lat = result.lat || result.center?.lat;
        const lon = result.lon || result.center?.lon;
        let distance = null;
        if (centerPoint && lat && lon) {
            distance = L.latLng(centerPoint).distanceTo(L.latLng(lat, lon)) / 1000;
        }
        return { id: result.id, lat, lon, tags: result.tags, name: result.tags?.name || '(بدون اسم)', distance, geometry: result.geometry };
    }

    async function fetchServicesInBounds(services) {
        const mapBounds = AppState.map.getBounds();
        const bbox = [mapBounds.getWest(), mapBounds.getSouth(), mapBounds.getEast(), mapBounds.getNorth()];
        const allTags = services.flatMap(s => s.tags || findServiceInfoByKey(s.key)?.service.tags).filter(Boolean);
        const query = buildOverpassQuery(bbox, allTags, services.some(s => s.isPolygon));
        return await fetchOverpassData(query);
    }
    
    async function fetchOverpassData(query) {
        const response = await fetch(CONFIG.API_PROXY_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ query })
        });
        if (!response.ok) throw new Error('فشل جلب البيانات من Overpass.');
        return response.json();
    }
    
    async function fetchIsochroneData(center, range, travelMode) {
        const response = await fetch(CONFIG.ISOCHRONE_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ locations: [center.lng, center.lat], range: range, travelMode: travelMode })
        });
        if (!response.ok) {
            const err = await response.json();
            console.error("Isochrone Error:", err);
            throw new Error(err.error?.message || 'فشل حساب زمن الوصول.');
        }
        return response.json();
    }
    
    function buildOverpassQuery(bbox, tags, isPolygon = false) {
        const uTags = [...new Set(tags)];
        const bboxStr = `${bbox[1]},${bbox[0]},${bbox[3]},${bbox[2]}`;
        const qParts = uTags.map(tag => {
            const [key, value] = tag.split('=');
            return `nwr["${key}"="${value}"](${bboxStr});`;
        }).join('');
        const outputFormat = isPolygon ? 'out geom;' : 'out center;';
        return `[out:json][timeout:25];(${qParts});${outputFormat}`;
    }

    function filterResultsInPolygon(elements, polygon) {
        const uElements = new Map();
        elements.forEach(el => {
            if (!uElements.has(el.id)) {
                const lat = el.lat || el.center?.lat;
                const lon = el.lon || el.center?.lon;
                if (lat && lon && turf.booleanPointInPolygon(turf.point([lon, lat]), polygon)) {
                    uElements.set(el.id, el);
                }
            }
        });
        return Array.from(uElements.values());
    }
    // #endregion

    // ---------------------------------------------------------------------------------
    // #region 7. عرض النتائج وتحديث الواجهة
    // ---------------------------------------------------------------------------------

    function displayInteractiveDashboard(analysisResult) {
        UI.dashboardContainer.classList.remove('hidden');
        UI.actionsButtonsGroup.classList.remove('hidden');

        UI.dashboardScoreValue.textContent = analysisResult.score;
        setTimeout(() => {
            UI.dashboardScoreGauge.style.width = `${analysisResult.score}%`;
        }, 100);

        UI.dashboardEnvValue.textContent = `${analysisResult.greenSpaceRatio}%`;

        if (AppState.scoreChart) AppState.scoreChart.destroy();
        const radarChartOptions = {
            responsive: true, maintainAspectRatio: false,
            scales: { r: { 
                angleLines: { color: 'rgba(127, 140, 141, 0.3)' }, 
                grid: { color: 'rgba(127, 140, 141, 0.3)' }, 
                pointLabels: { color: getComputedStyle(document.documentElement).getPropertyValue('--text-primary'), font: { family: "'Cairo', sans-serif", size: 12 } }, 
                ticks: { backdropColor: 'transparent', color: getComputedStyle(document.documentElement).getPropertyValue('--text-secondary'), stepSize: 25 }, 
                min: 0, max: 100 } }, 
            plugins: { legend: { display: false }, tooltip: { bodyFont: { family: "'Cairo', sans-serif" } } }
        };
        AppState.scoreChart = new Chart(UI.scoreChartCanvas, { type: 'radar', data: analysisResult.radarChartData, options: radarChartOptions });
        
        const categoryCounts = {};
        for (const categoryKey in analysisResult.rawResults) {
            const totalInCategory = Object.values(analysisResult.rawResults[categoryKey]).reduce((sum, r) => sum + r.length, 0);
            if (totalInCategory > 0) {
                 categoryCounts[CONFIG.SERVICES[categoryKey].name] = totalInCategory;
            }
        }
        
        const donutChartData = {
            labels: Object.keys(categoryCounts),
            datasets: [{
                label: 'عدد الخدمات',
                data: Object.values(categoryCounts),
                backgroundColor: ['#3498db', '#e74c3c', '#2ecc71', '#f1c40f', '#9b59b6', '#1abc9c'],
            }]
        };

        if (AppState.servicesDistributionChart) AppState.servicesDistributionChart.destroy();
        const donutChartOptions = {
            responsive: true, maintainAspectRatio: false,
            plugins: {
                legend: { position: 'bottom', labels: { color: getComputedStyle(document.documentElement).getPropertyValue('--text-primary'), font: { family: "'Cairo', sans-serif" } } },
                title: { display: true, text: 'توزيع الخدمات المتاحة', color: getComputedStyle(document.documentElement).getPropertyValue('--text-primary'), font: { family: "'Cairo', sans-serif", size: 16 } }
            }
        };
        AppState.servicesDistributionChart = new Chart(UI.servicesDistributionChartCanvas, { type: 'doughnut', data: donutChartData, options: donutChartOptions });
    }
    
    function displayComparisonScoreCard(analysisResult, scoreCardElement, chartStateKey, chartCanvasElement, environmentCardElement) {
        scoreCardElement.innerHTML = `<h3>مؤشر جودة الحياة</h3><div class="score-value">${analysisResult.score}</div><p class="score-details">يقيس المؤشر وفرة وتنوع وسهولة الوصول للخدمات.</p>`;
        scoreCardElement.classList.remove('hidden');

        if (analysisResult.greenSpaceRatio) {
            environmentCardElement.innerHTML = `<div class="environment-info"><h4><i class="fa-solid fa-seedling"></i> مؤشر البيئة</h4></div><div class="environment-value">${analysisResult.greenSpaceRatio}%</div>`;
            environmentCardElement.classList.remove('hidden');
        }
        
        const chartContainer = chartCanvasElement.parentElement;
        chartContainer.classList.remove('hidden');
        if (AppState[chartStateKey]) AppState[chartStateKey].destroy();
        
        const chartOptions = {
            responsive: true, maintainAspectRatio: false,
            scales: { r: { angleLines: { color: 'rgba(127, 140, 141, 0.3)' }, grid: { color: 'rgba(127, 140, 141, 0.3)' }, pointLabels: { font: { family: "'Cairo', sans-serif" } }, min: 0, max: 100 } }, 
            plugins: { legend: { display: false } }
        };
        AppState[chartStateKey] = new Chart(chartCanvasElement, { type: 'radar', data: analysisResult.radarChartData, options: chartOptions });
    }

    function displayGroupedResults(groupedResults, centerPoint) {
        UI.resultsList.innerHTML = '';
        AppState.resultsMarkersLayer.clearLayers();
        const mainFragment = document.createDocumentFragment();
        let totalFound = 0;
        
        for (const categoryKey in groupedResults) {
            const resultsForCategory = groupedResults[categoryKey];
            const categoryHasResults = Object.values(resultsForCategory).some(res => res.length > 0);
            if (!categoryHasResults) continue;

            const category = CONFIG.SERVICES[categoryKey];
            const categoryContainer = document.createElement('details');
            categoryContainer.className = 'result-category';
            categoryContainer.open = true;

            const summary = document.createElement('summary');
            const totalInCategory = Object.values(resultsForCategory).reduce((sum, r) => sum + r.length, 0);
            summary.textContent = `${category.name} (${totalInCategory})`;
            categoryContainer.appendChild(summary);
            totalFound += totalInCategory;

            const servicesFragment = document.createDocumentFragment();
            for (const serviceKey in resultsForCategory) {
                const results = resultsForCategory[serviceKey];
                if (results.length > 0) {
                    results.sort((a,b) => a.distance - b.distance).forEach(result => {
                        const serviceInfo = { service: CONFIG.SERVICES[categoryKey].services[serviceKey], category: categoryKey };
                        addResultMarkerToMap(result, serviceInfo);
                        servicesFragment.appendChild(createResultItemElement(result, serviceInfo, true));
                    });
                }
            }
            categoryContainer.appendChild(servicesFragment);
            mainFragment.appendChild(categoryContainer);
        }

        if (totalFound > 0) {
            UI.resultsTitle.textContent = "الخدمات بالتفصيل";
            UI.resultsList.appendChild(mainFragment);
        } else {
            UI.resultsList.innerHTML = '<p class="placeholder">لم يتم العثور على أي من الخدمات المحددة.</p>';
        }
    }
    
    function showSkeletonLoader() {
        let skeletonHTML = '<p style="text-align:center; color: var(--text-secondary);">جاري جلب الخدمات وتحليلها...</p>';
        for (let i = 0; i < 2; i++) {
            skeletonHTML += `
                <div class="skeleton-item">
                    <div class="skeleton skeleton-icon"></div>
                    <div class="skeleton-info">
                        <div class="skeleton-line"></div>
                        <div class="skeleton-line short"></div>
                    </div>
                </div>
            `;
        }
        UI.resultsList.innerHTML = skeletonHTML;
    }

    function addResultMarkerToMap(result, serviceInfo) {
        if (!result.lat || !result.lon) return;
        const icon = L.divIcon({ html: `<i class="fa-solid ${serviceInfo.service.icon}"></i>`, className: 'custom-marker-icon', iconSize: [35, 35] });
        const marker = L.marker([result.lat, result.lon], { icon });
        marker.bindPopup(`<b>${result.name}</b><p>${serviceInfo.service.name}</p>`);
        AppState.resultsMarkersLayer.addLayer(marker);
    }

    function createResultItemElement(result, serviceInfo, showRouteBtn) {
        const item = document.createElement('div');
        item.className = 'result-item';
        let distanceHtml = result.distance ? `<strong>${result.distance.toFixed(2)} كم</strong>` : '';
        let actionsHtml = showRouteBtn ? `<div class="actions"><button class="route-btn" title="عرض المسار"><i class="fa-solid fa-route"></i></button></div>` : '';
        item.innerHTML = `<div class="icon"><i class="fa-solid ${serviceInfo.service.icon}"></i></div><div class="info"><h4>${result.name}</h4><p>${serviceInfo.service.name} ${distanceHtml ? `- ${distanceHtml}`: ''}</p></div>${actionsHtml}`;
        item.querySelector('.info').addEventListener('click', () => AppState.map.setView([result.lat, result.lon], 17));
        if (showRouteBtn) {
            item.querySelector('.route-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                getAndDrawRoute(AppState.centerMarkers[0], result);
            });
        }
        return item;
    }

    async function getAndDrawRoute(startPoint, destination) {
        if (!startPoint) return;
        AppState.routeLayer.clearLayers();
        setLoadingState(true, 'جاري رسم المسار...');
        try {
            const start = startPoint.getLatLng();
            const response = await fetch(CONFIG.DIRECTIONS_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ start: [start.lng, start.lat], end: [destination.lon, destination.lat], travelMode: AppState.travelMode })
            });
            if (!response.ok) throw new Error('Failed to fetch directions.');
            const routeData = await response.json();
            const routeLayer = L.geoJSON(routeData, { style: { color: '#e74c3c', weight: 5, opacity: 0.8 } });
            AppState.routeLayer.addLayer(routeLayer);
            AppState.map.fitBounds(routeLayer.getBounds().pad(0.2));
        } catch (error) {
            console.error('Routing Error:', error);
            showErrorState(true, 'فشل في رسم المسار.');
        } finally {
            setLoadingState(false);
        }
    }

    function showToast(message, isError = false) {
        UI.toast.textContent = message;
        UI.toast.className = `toast show ${isError ? 'error' : ''}`;
        setTimeout(() => { UI.toast.className = 'toast' }, 3000);
    }

    function setLoadingState(isLoading, message = 'جاري تحليل نبض المدينة...') {
        AppState.isLoading = isLoading;
        UI.loader.querySelector('p').textContent = message;
        UI.loader.classList.toggle('hidden', !isLoading);
        if (isLoading) showErrorState(false);
        UI.analyzeBtn.disabled = isLoading;
        UI.geolocationBtn.disabled = isLoading;
    }

    function showErrorState(hasError, message = 'عفواً، حدث خطأ.') {
        UI.errorMessage.querySelector('p').textContent = message;
        UI.errorMessage.classList.toggle('hidden', !hasError);
        if(hasError) UI.resultsList.innerHTML = '';
    }
    // #endregion

    // ---------------------------------------------------------------------------------
    // #region 8. "رؤية نبض"
    // ---------------------------------------------------------------------------------
    async function analyzeWithNabdVision(latlng) {
        UI.nabdVisionModal.classList.remove('hidden');
        UI.nabdVisionLoader.classList.remove('hidden');
        UI.nabdVisionResult.classList.add('hidden');
        UI.nabdVisionStreetViewImg.src = '';
        UI.nabdVisionStreetViewImg.style.display = 'none';


        try {
            const response = await fetch(CONFIG.AI_VISION_API_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ lat: latlng.lat, lng: latlng.lng })
            });
            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'فشل تحليل الصورة.');
            }
            const data = await response.json();
            
            UI.nabdVisionStreetViewImg.src = data.imageUrl;
            UI.nabdVisionStreetViewImg.style.display = 'block';
            UI.nabdVisionResult.innerHTML = data.analysis;

        } catch (error) {
            console.error("Nabd Vision Error:", error);
            UI.nabdVisionResult.innerHTML = `<p style="color:var(--danger-color)"><strong>خطأ:</strong> ${error.message}</p>`;
        } finally {
            UI.nabdVisionLoader.classList.add('hidden');
            UI.nabdVisionResult.classList.remove('hidden');
        }
    }
    // #endregion


    // ---------------------------------------------------------------------------------
    // #region 9. وظائف مساعدة وتصدير
    // ---------------------------------------------------------------------------------

    function calculateRealEstateIndex() {
        const basePrice = parseFloat(UI.basePriceInput.value);
        const score = AppState.currentAnalysis.score;
        if (isNaN(basePrice) || basePrice <= 0 || !score) {
            UI.realEstateOutput.innerHTML = '';
            return;
        }
        const greenFactor = (AppState.currentAnalysis.greenSpaceRatio || 0) / 100;
        const premiumFactor = (score / 200) + greenFactor;
        const estimatedPrice = basePrice * (1 + premiumFactor);
        const priceDifference = estimatedPrice - basePrice;
        UI.realEstateOutput.innerHTML = `<p>السعر التقديري للمتر: <strong>${Math.round(estimatedPrice).toLocaleString()} ج.م</strong></p><small>بناءً على مؤشر جودة الحياة والبيئة، القيمة المضافة تقدر بـ <strong>+${Math.round(priceDifference).toLocaleString()} ج.م</strong> عن المتوسط.</small>`;
    }
    
    function triggerDownload(content, fileName, mimeType) {
        const a = document.createElement('a');
        const blob = new Blob([content], { type: mimeType });
        a.href = URL.createObjectURL(blob);
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
    }
    
    function exportResultsToCSV() {
        if (!AppState.currentAnalysis.type || (AppState.currentAnalysis.type !== 'single' && AppState.currentAnalysis.type !== 'explore')) {
            showToast('التصدير بصيغة CSV متاح فقط في وضع التحليل الفردي أو الاستكشاف.', true);
            return;
        }
        
        let csvContent = "\uFEFF"; 
        csvContent += "Name,Service,Category,Latitude,Longitude,Distance_km\r\n";
        
        const processResults = (results) => {
            let rows = [];
            if (Array.isArray(results)) {
                results.forEach(res => {
                    const info = findServiceInfoByTags(res.tags);
                    if (info) {
                        const name = `"${(res.name || '').replace(/"/g, '""')}"`; 
                        rows.push([name, info.service.name, CONFIG.SERVICES[info.category].name, res.lat, res.lon, ''].join(','));
                    }
                });
            } else {
                 for (const categoryKey in results) {
                    for (const serviceKey in results[categoryKey]) {
                        results[categoryKey][serviceKey].forEach(res => {
                            const service = CONFIG.SERVICES[categoryKey].services[serviceKey];
                            const name = `"${(res.name || '').replace(/"/g, '""')}"`;
                            rows.push([name, service.name, CONFIG.SERVICES[categoryKey].name, res.lat, res.lon, res.distance.toFixed(3)].join(','));
                        });
                    }
                }
            }
            return rows.join('\r\n');
        };
        
        csvContent += processResults(AppState.currentAnalysis.rawResults);
        triggerDownload(csvContent, 'nabd_almadina_results.csv', 'text/csv;charset=utf-8;');
    }
    
    function exportResultsToGeoJSON() {
        let geojson;
        const { type } = AppState.currentAnalysis;

        if (type === 'finder' && AppState.currentAnalysis.resultsGeoJSON) {
            geojson = AppState.currentAnalysis.resultsGeoJSON;
        } else if (type === 'single' || type === 'explore') {
            let features = [];
            const results = AppState.currentAnalysis.rawResults || [];
            
            const processPoints = (pointList) => {
                 pointList.forEach(p => {
                     const serviceInfo = findServiceInfoByTags(p.tags);
                     features.push(turf.point([p.lon, p.lat], { name: p.name, ...p.tags, serviceName: serviceInfo?.service.name, serviceCategory: serviceInfo?.category, distance_km: p.distance }));
                 });
            };

            if (Array.isArray(results)) {
                processPoints(results);
            } else {
                Object.values(results).forEach(cat => Object.values(cat).forEach(serviceList => processPoints(serviceList)));
            }
            geojson = turf.featureCollection(features);

        } else {
             showToast('لا توجد بيانات قابلة للتصدير في هذا الوضع.', true);
             return;
        }
        
        triggerDownload(JSON.stringify(geojson, null, 2), 'nabd_almadina_results.geojson', 'application/json');
    }

    function exportResultsToKML() {
        if (!AppState.currentAnalysis.type || !['single', 'explore'].includes(AppState.currentAnalysis.type)) {
            showToast('التصدير بصيغة KML متاح فقط في وضع التحليل الفردي أو الاستكشاف.', true);
            return;
        }
        
        const escapeXml = (unsafe) => {
            if (typeof unsafe !== 'string') return '';
            return unsafe.replace(/[<>&'"]/g, c => {
                switch (c) {
                    case '<': return '<';
                    case '>': return '>';
                    case '&': return '&';
                    // الكود الصحيح
                    case '\'': return '\'';
                    case '"': return '\"';
                    default: return c;
                }
            });
        };

        let placemarks = '';
        const results = AppState.currentAnalysis.rawResults;

        const processPlacemarks = (pointList) => {
            pointList.forEach(p => {
                if (!p.lat || !p.lon) return;
                const info = findServiceInfoByTags(p.tags);
                if (!info) return; 
                const name = escapeXml(p.name);
                let description = `<b>الخدمة:</b> ${escapeXml(info.service.name)}<br>`;
                description += `<b>الفئة:</b> ${escapeXml(CONFIG.SERVICES[info.category].name)}<br>`;
                if (p.distance != null) {
                    description += `<b>المسافة:</b> ${p.distance.toFixed(2)} كم`;
                }

                placemarks += `
        <Placemark>
            <name>${name}</name>
            <description><![CDATA[${description}]]></description>
            <Point>
                <coordinates>${p.lon},${p.lat},0</coordinates>
            </Point>
        </Placemark>`;
            });
        };

        if (Array.isArray(results)) { // Explore
            processPlacemarks(results);
        } else { // Single
            Object.values(results).forEach(cat => Object.values(cat).forEach(serviceList => processPlacemarks(serviceList)));
        }

        const kmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
    <Document>
        <name>نتائج نبض المدينة</name>
        ${placemarks}
    </Document>
</kml>`;

        triggerDownload(kmlContent, 'nabd_almadina_results.kml', 'application/vnd.google-earth.kml+xml');
    }
    
    async function generatePdfReport() {
        if (AppState.currentAnalysis.type !== 'single' || !AppState.currentAnalysis.score) {
            showToast('طباعة التقارير متاحة فقط في وضع التحليل الفردي بعد اكتمال التحليل.', true);
            return;
        }
        setLoadingState(true, 'جاري إنشاء التقرير...');
        
        UI.reportTitle.classList.remove('hidden');

        try {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
            const A4_WIDTH = 210;
            const MARGIN = 15;
            const contentWidth = A4_WIDTH - (MARGIN * 2);

            const reportCanvas = await html2canvas(UI.printableReportArea, { 
                logging: false,
                backgroundColor: getComputedStyle(document.documentElement).getPropertyValue('--background-secondary')
            });
            const reportImg = reportCanvas.toDataURL('image/png');
            
            const mapCanvas = await html2canvas(UI.mapContainer, {
                useCORS: true,
                logging: false,
                onclone: (doc) => {
                    const controls = doc.querySelectorAll('.leaflet-control-container');
                    controls.forEach(c => c.style.display = 'none');
                }
            });
            const mapImg = mapCanvas.toDataURL('image/jpeg', 0.8);
            
            const reportImgHeight = (reportCanvas.height * contentWidth) / reportCanvas.width;
            doc.addImage(reportImg, 'PNG', MARGIN, MARGIN, contentWidth, reportImgHeight);

            doc.addPage();
            const mapImgHeight = (mapCanvas.height * contentWidth) / mapCanvas.width;
            doc.addImage(mapImg, 'JPEG', MARGIN, MARGIN, contentWidth, mapImgHeight);

            doc.save('Nabd_AlMadina_Report.pdf');

        } catch (error) {
            console.error("PDF generation failed:", error);
            showErrorState(true, "فشل إنشاء التقرير. حاول مرة أخرى.");
        } finally {
            setLoadingState(false);
            UI.reportTitle.classList.add('hidden');
        }
    }


    function saveSettings() {
        const settings = {
            radius: UI.radiusSlider.value,
            time: UI.timeSlider.value,
            analysisMode: AppState.analysisMode,
            travelMode: AppState.travelMode,
            theme: document.documentElement.getAttribute('data-theme') || 'light'
        };
        if (AppState.centerMarkers.length > 0) {
            settings.lastLocation = AppState.centerMarkers[0].getLatLng();
        }
        localStorage.setItem('nabd_settings_v10', JSON.stringify(settings));
    }

    function loadSettings() {
        const settings = JSON.parse(localStorage.getItem('nabd_settings_v10'));
        if (!settings) return;
        if (settings.radius) { UI.radiusSlider.value = settings.radius; UI.radiusValueSpan.textContent = settings.radius; }
        if (settings.time) { UI.timeSlider.value = settings.time; UI.timeValueSpan.textContent = settings.time; }
        if (settings.analysisMode) {
            AppState.analysisMode = settings.analysisMode;
            document.querySelector(`.mode-btn[data-mode="${settings.analysisMode}"]`)?.click();
        }
        if (settings.travelMode) {
            AppState.travelMode = settings.travelMode;
            document.querySelector(`.travel-btn[data-travel="${settings.travelMode}"]`)?.click();
        }
        if (settings.lastLocation) handleMapClick({ latlng: settings.lastLocation });
        if (settings.theme) {
             document.documentElement.setAttribute('data-theme', settings.theme);
             UI.themeToggleBtn.innerHTML = settings.theme === 'dark' ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
        }
    }

    function initializeTheme() {
        const savedTheme = JSON.parse(localStorage.getItem('nabd_settings_v10'))?.theme || 'light';
        document.documentElement.setAttribute('data-theme', savedTheme);
        UI.themeToggleBtn.innerHTML = savedTheme === 'dark' ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
    }

    function toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        document.documentElement.setAttribute('data-theme', newTheme);
        UI.themeToggleBtn.innerHTML = newTheme === 'dark' ? '<i class="fa-solid fa-sun"></i>' : '<i class="fa-solid fa-moon"></i>';
        saveSettings();
    }
    
    function encodeStateToURL(){if(AppState.mainMode==='compare' || AppState.mainMode==='analyze'){if(AppState.centerMarkers.length===0){showToast('خطأ: يجب تحديد موقع أولاً لمشاركته.',true);return;}}const state={v:10,m:AppState.mainMode,am:AppState.analysisMode,tm:AppState.travelMode,p:UI.profileSelect.value,s:getSelectedServices(UI.serviceSelect).map(s=>s.key),c:AppState.centerMarkers.map(m=>m.getLatLng()),map:{z:AppState.map.getZoom(),c:AppState.map.getCenter()}};if(state.am==='radius'){state.r=UI.radiusSlider.value;}else{state.t=UI.timeSlider.value;}try{const jsonString=JSON.stringify(state);const encoded=btoa(encodeURIComponent(jsonString));const url=`${window.location.protocol}//${window.location.host}${window.location.pathname}#${encoded}`;navigator.clipboard.writeText(url).then(()=>{showToast('تم نسخ رابط المشاركة بنجاح!');},()=>{showToast('فشل نسخ الرابط.',true);});}catch(e){showToast('حدث خطأ أثناء إنشاء الرابط.',true);console.error("Encoding error: ",e);}}
    function decodeStateFromURL(){if(!window.location.hash)return false;try{const encoded=window.location.hash.substring(1);const jsonString=decodeURIComponent(atob(encoded));const state=JSON.parse(jsonString);if(state.v<10){console.warn("Invalid state version.");return false;}document.querySelector(`.main-mode-btn[data-main-mode="${state.m}"]`)?.click();document.querySelector(`.mode-btn[data-mode="${state.am}"]`)?.click();document.querySelector(`.travel-btn[data-travel="${state.tm}"]`)?.click();if(state.r){UI.radiusSlider.value=state.r;UI.radiusValueSpan.textContent=state.r;}if(state.t){UI.timeSlider.value=state.t;UI.timeValueSpan.textContent=state.t;}UI.profileSelect.value=state.p;Array.from(UI.serviceSelect.options).forEach(opt=>{opt.selected=state.s.includes(opt.value);});AppState.map.setView(state.map.c,state.map.z);state.c.forEach((pos,index)=>{const id=state.m==='compare'?(index===0?'A':'B'):null;setCenterMarker(L.latLng(pos.lat,pos.lng),id);});if(AppState.centerMarkers.length>0 && (state.m === 'analyze' || state.m === 'compare')){UI.analyzeBtn.disabled=false;runAnalysis();}return true;}catch(error){console.error("Failed to decode state from URL:",error);history.pushState("",document.title,window.location.pathname+window.location.search);return false;}}

    // #endregion

    initializeApp();
});
