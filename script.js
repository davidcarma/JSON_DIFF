class JSONBrowser {
    constructor() {
        console.log('JSONBrowser constructor called');
        this.files = new Map(); // Store file data
        this.selectedFiles = new Set(); // Track selected files for comparison
        this.activeTab = null;
        this.syncScroll = true; // Enable synchronized scrolling
        this.sortArrays = true; // Enable array sorting for diff
        this.ignoreWhitespace = false; // Ignore inner whitespace within lines
        this.ignoreLineEnds = false; // Ignore leading/trailing whitespace per line
        this.ignorePunctuation = false; // Ignore punctuation differences in diff
        this.ignoreCase = false; // Ignore case differences in diff
        this.normalizeArabic = false; // Normalize Arabic text variants for better matching
        this.inlineSubstrings = true; // Highlight substrings inside modified lines
        
        this.debugInfo = null; // Store debug information for export
        this.isEditing = false; // Track if currently in edit mode
        this.originalJsonText = ''; // Store original JSON for reset
        
        console.log('Initializing elements...');
        this.initializeElements();
        console.log('Attaching event listeners...');
        this.attachEventListeners();
        console.log('Updating status...');
        this.updateStatus('Ready to load JSON files');
        console.log('JSONBrowser initialization complete');
    }

    initializeElements() {
        // Get DOM elements with error checking
        const elements = {
            dropZone: 'drop-zone',
            fileInput: 'file-input',
            tabsContainer: 'tabs-container',
            tabsList: 'tabs-list',
            scrollLeftBtn: 'scroll-left',
            scrollRightBtn: 'scroll-right',
            selectionCount: 'selection-count',
            compareBtn: 'compare-btn',
            clearAllBtn: 'clear-all-btn',
            addFilesBtn: 'add-files-btn',
            themeToggleBtn: 'theme-toggle-btn',
            contentArea: 'content-area',
            singleView: 'single-view',
            compareView: 'compare-view',
            closeCompareBtn: 'close-compare-btn',
            debugExportBtn: 'debug-export-btn',
            sortArraysCheckbox: 'sort-arrays',
            ignoreWhitespaceCheckbox: 'ignore-whitespace',
            ignoreLineEndsCheckbox: 'ignore-line-ends',
            ignorePunctuationCheckbox: 'ignore-punctuation',
            ignoreCaseCheckbox: 'ignore-case',
            normalizeArabicCheckbox: 'normalize-arabic',
            inlineSubstringsCheckbox: 'inline-substrings',
            syncScrollCheckbox: 'sync-scroll',
            statusText: 'status-text',
            editToggleBtn: 'edit-toggle-btn',
            saveBtn: 'save-btn',
            downloadBtn: 'download-btn',
            jsonEditor: 'json-editor',
            editorStatusText: 'editor-status-text',
            singleJsonContent: 'single-json-content',
            singleJsonEditor: 'single-json-editor'
        };

        for (const [property, id] of Object.entries(elements)) {
            const element = document.getElementById(id);
            if (!element) {
                console.error(`Element not found: ${id}`);
                // Create a dummy element to prevent errors
                this[property] = { addEventListener: () => {}, style: {}, textContent: '', disabled: false };
            } else {
                this[property] = element;
            }
        }
    }

    attachEventListeners() {
        // Drop zone events - make entire page a drop zone
        this.dropZone.addEventListener('click', () => this.fileInput.click());
        
        // Full page drop events with better handling
        document.addEventListener('dragover', this.handleDragOver.bind(this));
        document.addEventListener('drop', this.handleDrop.bind(this));
        
        // Use dragenter/dragleave for better overlay control
        let dragCounter = 0;
        document.addEventListener('dragenter', (e) => {
            e.preventDefault();
            dragCounter++;
            if (e.dataTransfer && e.dataTransfer.types && e.dataTransfer.types.includes('Files')) {
                this.showDropOverlay();
            }
        });
        
        document.addEventListener('dragleave', (e) => {
            e.preventDefault();
            dragCounter--;
            if (dragCounter === 0) {
                this.hideDropOverlay();
            }
        });

        // File input
        this.fileInput.addEventListener('change', this.handleFileSelect.bind(this));

        // Header buttons
        this.compareBtn.addEventListener('click', this.showComparison.bind(this));
        this.clearAllBtn.addEventListener('click', this.clearAll.bind(this));
        this.addFilesBtn.addEventListener('click', () => this.fileInput.click());
        this.themeToggleBtn.addEventListener('click', this.toggleTheme.bind(this));
        this.closeCompareBtn.addEventListener('click', this.closeComparison.bind(this));
        this.debugExportBtn.addEventListener('click', this.exportDebugInfo.bind(this));

        // Tab scroll buttons
        this.scrollLeftBtn.addEventListener('click', () => this.scrollTabs('left'));
        this.scrollRightBtn.addEventListener('click', () => this.scrollTabs('right'));

        // Diff controls
        this.sortArraysCheckbox.addEventListener('change', (e) => {
            this.sortArrays = e.target.checked;
            if (this.compareView.style.display !== 'none') {
                this.renderComparison(); // Re-render if comparison is active
            }
        });
        this.ignoreWhitespaceCheckbox.addEventListener('change', (e) => {
            this.ignoreWhitespace = e.target.checked;
            if (this.compareView.style.display !== 'none') {
                this.renderComparison();
            }
        });
        this.ignorePunctuationCheckbox.addEventListener('change', (e) => {
            this.ignorePunctuation = e.target.checked;
            if (this.compareView.style.display !== 'none') {
                this.renderComparison();
            }
        });
        this.ignoreCaseCheckbox.addEventListener('change', (e) => {
            this.ignoreCase = e.target.checked;
            if (this.compareView.style.display !== 'none') {
                this.renderComparison();
            }
        });
        this.normalizeArabicCheckbox.addEventListener('change', (e) => {
            this.normalizeArabic = e.target.checked;
            if (this.compareView.style.display !== 'none') {
                this.renderComparison();
            }
        });
        this.inlineSubstringsCheckbox.addEventListener('change', (e) => {
            this.inlineSubstrings = e.target.checked;
            if (this.compareView.style.display !== 'none') {
                this.renderComparison();
            }
        });
        this.ignoreLineEndsCheckbox.addEventListener('change', (e) => {
            this.ignoreLineEnds = e.target.checked;
            if (this.compareView.style.display !== 'none') {
                this.renderComparison();
            }
        });
        
        this.syncScrollCheckbox.addEventListener('change', (e) => {
            this.syncScroll = e.target.checked;
            this.setupSyncScroll();
        });

        // Editor controls
        this.editToggleBtn.addEventListener('click', this.toggleEditMode.bind(this));
        this.saveBtn.addEventListener('click', this.saveJson.bind(this));
        this.downloadBtn.addEventListener('click', this.downloadJson.bind(this));
        
        // JSON editor real-time validation
        this.jsonEditor.addEventListener('input', this.validateJson.bind(this));

        // Initialize theme
        this.initializeTheme();

        // Initialize highlight.js
        if (typeof hljs !== 'undefined') {
            hljs.highlightAll();
        }
    }

    handleDragOver(e) {
        e.preventDefault();
        e.stopPropagation();
    }

    handleDrop(e) {
        e.preventDefault();
        e.stopPropagation();
        this.hideDropOverlay();
        
        // Check if we have files
        if (!e.dataTransfer || !e.dataTransfer.files) {
            this.updateStatus('No files detected in drop');
            return;
        }
        
        const files = Array.from(e.dataTransfer.files).filter(file => 
            file.type === 'application/json' || file.name.toLowerCase().endsWith('.json')
        );
        
        if (files.length === 0) {
            this.updateStatus('Please drop JSON files only');
            return;
        }

        this.loadFiles(files);
    }

    handleFileSelect(e) {
        const files = Array.from(e.target.files);
        this.loadFiles(files);
        e.target.value = ''; // Reset input
    }

    async loadFiles(files) {
        this.updateStatus(`Loading ${files.length} file(s)...`);
        
        for (const file of files) {
            try {
                await this.loadFile(file);
            } catch (error) {
                console.error(`Error loading ${file.name}:`, error);
                this.updateStatus(`Error loading ${file.name}: ${error.message}`);
            }
        }

        this.updateUI();
        this.updateStatus(`Loaded ${this.files.size} file(s)`);
    }

    async loadFile(file) {
        const text = await this.readFileAsText(file);
        
        try {
            const jsonData = JSON.parse(text);
            const fileInfo = {
                name: file.name,
                size: file.size,
                content: text,
                data: jsonData,
                formattedContent: this.formatJsonForComparison(jsonData)
            };
            
            this.files.set(file.name, fileInfo);
        } catch (error) {
            throw new Error(`Invalid JSON in ${file.name}`);
        }
    }

    readFileAsText(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = e => resolve(e.target.result);
            reader.onerror = () => reject(new Error('Failed to read file'));
            reader.readAsText(file);
        });
    }

    updateUI() {
        if (this.files.size === 0) {
            this.showDropZone();
            this.addFilesBtn.style.display = 'none';
            return;
        }

        // Hide the drop zone when files are loaded
        this.hideDropZone();
        this.addFilesBtn.style.display = 'inline-block';
        
        this.renderTabs();
        
        if (!this.activeTab && this.files.size > 0) {
            this.activeTab = this.files.keys().next().value;
        }
        
        this.showSingleView();
    }

    showDropZone() {
        this.dropZone.style.display = 'flex';
        this.tabsContainer.style.display = 'none';
        this.singleView.style.display = 'none';
        this.compareView.style.display = 'none';
    }

    hideDropZone() {
        this.dropZone.style.display = 'none';
        this.tabsContainer.style.display = 'block';
    }

    showDropOverlay() {
        // Create or show full-page drop overlay
        let overlay = document.getElementById('drop-overlay');
        if (!overlay) {
            overlay = document.createElement('div');
            overlay.id = 'drop-overlay';
            overlay.className = 'drop-overlay';
            overlay.innerHTML = `
                <div class="drop-overlay-content">
                    <div class="drop-icon">📁</div>
                    <h2>Drop JSON files anywhere</h2>
                    <p>Release to add files to the browser</p>
                </div>
            `;
            document.body.appendChild(overlay);
        }
        overlay.style.display = 'flex';
    }

    hideDropOverlay() {
        const overlay = document.getElementById('drop-overlay');
        if (overlay) {
            overlay.style.display = 'none';
        }
    }

    renderTabs() {
        this.tabsList.innerHTML = '';
        
        for (const [fileName, fileInfo] of this.files) {
            const tab = this.createTab(fileName, fileInfo);
            this.tabsList.appendChild(tab);
        }
        
        this.updateSelectionCount();
        this.updateScrollButtons();
    }

    updateScrollButtons() {
        const tabsList = this.tabsList;
        
        // Use setTimeout to ensure DOM is updated
        setTimeout(() => {
            const canScrollLeft = tabsList.scrollLeft > 10;
            const canScrollRight = tabsList.scrollLeft < (tabsList.scrollWidth - tabsList.clientWidth - 10);
            const hasOverflow = tabsList.scrollWidth > tabsList.clientWidth;
            
            this.scrollLeftBtn.style.display = (hasOverflow && canScrollLeft) ? 'flex' : 'none';
            this.scrollRightBtn.style.display = (hasOverflow && canScrollRight) ? 'flex' : 'none';
        }, 100);
        
        // Add scroll event listener to update buttons (only once)
        if (!tabsList.hasScrollListener) {
            tabsList.addEventListener('scroll', () => {
                const canScrollLeft = tabsList.scrollLeft > 10;
                const canScrollRight = tabsList.scrollLeft < (tabsList.scrollWidth - tabsList.clientWidth - 10);
                const hasOverflow = tabsList.scrollWidth > tabsList.clientWidth;
                
                this.scrollLeftBtn.style.display = (hasOverflow && canScrollLeft) ? 'flex' : 'none';
                this.scrollRightBtn.style.display = (hasOverflow && canScrollRight) ? 'flex' : 'none';
            });
            tabsList.hasScrollListener = true;
        }
    }

    scrollTabs(direction) {
        const scrollAmount = 300;
        if (direction === 'left') {
            this.tabsList.scrollBy({ left: -scrollAmount, behavior: 'smooth' });
        } else {
            this.tabsList.scrollBy({ left: scrollAmount, behavior: 'smooth' });
        }
        
        // Update buttons after scroll
        setTimeout(() => this.updateScrollButtons(), 300);
    }

    createTab(fileName, fileInfo) {
        const tab = document.createElement('div');
        tab.className = 'tab';
        tab.dataset.fileName = fileName;
        
        if (fileName === this.activeTab) {
            tab.classList.add('active');
        }
        
        if (this.selectedFiles.has(fileName)) {
            tab.classList.add('selected');
        }

        tab.innerHTML = `
            <input type="checkbox" class="tab-checkbox" ${this.selectedFiles.has(fileName) ? 'checked' : ''}>
            <span class="tab-name">${fileName}</span>
            <button class="tab-close">×</button>
        `;

        // Tab click to view
        tab.addEventListener('click', (e) => {
            if (e.target.classList.contains('tab-checkbox')) {
                this.toggleFileSelection(fileName);
            } else if (e.target.classList.contains('tab-close')) {
                e.stopPropagation();
                this.closeFile(fileName);
            } else {
                this.setActiveTab(fileName);
            }
        });

        // Checkbox change
        const checkbox = tab.querySelector('.tab-checkbox');
        checkbox.addEventListener('change', () => {
            this.toggleFileSelection(fileName);
        });

        return tab;
    }

    setActiveTab(fileName) {
        this.activeTab = fileName;
        this.renderTabs();
        this.showSingleView();
    }

    toggleFileSelection(fileName) {
        if (this.selectedFiles.has(fileName)) {
            this.selectedFiles.delete(fileName);
        } else {
            this.selectedFiles.add(fileName);
        }
        
        this.renderTabs();
        this.updateCompareButton();
    }

    updateSelectionCount() {
        const count = this.selectedFiles.size;
        this.selectionCount.textContent = `${count} selected`;
    }

    updateCompareButton() {
        this.compareBtn.disabled = this.selectedFiles.size < 2;
    }

    closeFile(fileName) {
        this.files.delete(fileName);
        this.selectedFiles.delete(fileName);
        
        if (this.activeTab === fileName) {
            this.activeTab = this.files.size > 0 ? this.files.keys().next().value : null;
        }
        
        this.updateUI();
    }

    clearAll() {
        this.files.clear();
        this.selectedFiles.clear();
        this.activeTab = null;
        this.addFilesBtn.style.display = 'none';
        this.updateUI();
        this.updateStatus('All files cleared');
    }

    showSingleView() {
        this.singleView.style.display = 'flex';
        this.compareView.style.display = 'none';
        
        if (this.activeTab && this.files.has(this.activeTab)) {
            this.renderSingleFile(this.files.get(this.activeTab));
        }
    }

    renderSingleFile(fileInfo) {
        document.getElementById('single-file-name').textContent = fileInfo.name;
        document.getElementById('single-file-size').textContent = this.formatFileSize(fileInfo.size);
        
        // Store original JSON text for editing
        this.originalJsonText = this.formatJsonForComparison(fileInfo.data);
        
        const container = document.getElementById('single-json-content');
        container.innerHTML = '';
        
        // Create custom JSON tree
        const treeElement = this.createJsonTree(fileInfo.data);
        container.appendChild(treeElement);
        
        // Reset edit mode when switching files
        this.exitEditMode();
    }

    toggleEditMode() {
        if (this.isEditing) {
            this.exitEditMode();
        } else {
            this.enterEditMode();
        }
    }

    enterEditMode() {
        this.isEditing = true;
        this.editToggleBtn.textContent = '👁️ View';
        this.saveBtn.style.display = 'inline-block';
        
        // Hide tree view, show editor
        this.singleJsonContent.style.display = 'none';
        this.singleJsonEditor.style.display = 'flex';
        
        // Populate editor with current JSON
        this.jsonEditor.value = this.originalJsonText;
        this.validateJson();
        
        // Focus the editor
        setTimeout(() => this.jsonEditor.focus(), 100);
    }

    exitEditMode() {
        this.isEditing = false;
        this.editToggleBtn.textContent = '✏️ Edit';
        this.saveBtn.style.display = 'none';
        
        // Show tree view, hide editor
        this.singleJsonContent.style.display = 'block';
        this.singleJsonEditor.style.display = 'none';
    }

    validateJson() {
        const jsonText = this.jsonEditor.value.trim();
        const statusElement = this.editorStatusText;
        
        if (!jsonText) {
            statusElement.textContent = 'Empty';
            statusElement.className = '';
            return false;
        }
        
        try {
            JSON.parse(jsonText);
            statusElement.textContent = 'Valid JSON';
            statusElement.className = 'valid';
            return true;
        } catch (error) {
            statusElement.textContent = `Error: ${error.message}`;
            statusElement.className = 'error';
            return false;
        }
    }

    saveJson() {
        if (!this.validateJson()) {
            this.updateStatus('Cannot save: Invalid JSON');
            return;
        }
        
        const jsonText = this.jsonEditor.value.trim();
        
        try {
            const parsedData = JSON.parse(jsonText);
            
            // Update the file data
            if (this.activeTab && this.files.has(this.activeTab)) {
                const fileInfo = this.files.get(this.activeTab);
                fileInfo.data = parsedData;
                fileInfo.size = new Blob([jsonText]).size;
                
                // Update the original text
                this.originalJsonText = this.formatJsonForComparison(parsedData);
                
                // Update the display
                document.getElementById('single-file-size').textContent = this.formatFileSize(fileInfo.size);
                
                // Exit edit mode and refresh the tree view
                this.exitEditMode();
                this.renderSingleFile(fileInfo);
                
                this.updateStatus('JSON saved successfully');
            }
        } catch (error) {
            this.updateStatus(`Save failed: ${error.message}`);
        }
    }

    downloadJson() {
        let jsonText, fileName;
        
        if (this.isEditing) {
            // Download current editor content
            if (!this.validateJson()) {
                this.updateStatus('Cannot download: Invalid JSON');
                return;
            }
            jsonText = this.jsonEditor.value.trim();
        } else {
            // Download current file data
            jsonText = this.originalJsonText;
        }
        
        if (this.activeTab && this.files.has(this.activeTab)) {
            fileName = this.files.get(this.activeTab).name;
        } else {
            fileName = 'edited.json';
        }
        
        // Create and trigger download
        const blob = new Blob([jsonText], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        
        this.updateStatus(`Downloaded ${fileName}`);
    }

    createJsonTree(data, key = null, level = 0) {
        const container = document.createElement('div');
        container.className = 'json-tree';
        
        const node = this.createJsonNode(data, key, level);
        container.appendChild(node);
        
        return container;
    }

    createJsonNode(value, key = null, level = 0) {
        const node = document.createElement('div');
        node.className = 'json-node';
        
        const line = document.createElement('div');
        line.className = 'json-line';
        
        // Determine value type
        const type = this.getValueType(value);
        const isExpandable = type === 'object' || type === 'array';
        
        // Create toggle button
        const toggle = document.createElement('button');
        toggle.className = `json-toggle ${isExpandable ? 'expanded' : 'leaf'}`;
        toggle.onclick = () => this.toggleNode(node);
        line.appendChild(toggle);
        
        // Create key if exists
        if (key !== null) {
            const keySpan = document.createElement('span');
            keySpan.className = 'json-key';
            keySpan.textContent = key;
            line.appendChild(keySpan);
            
            const colon = document.createElement('span');
            colon.className = 'json-colon';
            colon.textContent = ':';
            line.appendChild(colon);
        }
        
        // Create value
        const valueContainer = document.createElement('span');
        valueContainer.className = 'json-value';
        
        if (isExpandable) {
            // Show opening bracket and summary
            const bracket = document.createElement('span');
            bracket.className = 'json-bracket';
            bracket.textContent = type === 'array' ? '[' : '{';
            valueContainer.appendChild(bracket);
            
            const summary = document.createElement('span');
            summary.className = 'json-summary';
            const count = type === 'array' ? value.length : Object.keys(value).length;
            summary.textContent = ` ${count} ${type === 'array' ? 'items' : 'properties'} `;
            valueContainer.appendChild(summary);
            
            const closeBracket = document.createElement('span');
            closeBracket.className = 'json-bracket';
            closeBracket.textContent = type === 'array' ? ']' : '}';
            valueContainer.appendChild(closeBracket);
        } else {
            // Show primitive value
            const valueSpan = document.createElement('span');
            valueSpan.className = `json-${type}`;
            valueSpan.textContent = this.formatValue(value, type);
            valueContainer.appendChild(valueSpan);
        }
        
        line.appendChild(valueContainer);
        node.appendChild(line);
        
        // Create children container for expandable items
        if (isExpandable) {
            const children = document.createElement('div');
            children.className = 'json-children';
            
            if (type === 'array') {
                value.forEach((item, index) => {
                    const childNode = this.createJsonNode(item, index, level + 1);
                    children.appendChild(childNode);
                });
            } else {
                Object.entries(value).forEach(([childKey, childValue]) => {
                    const childNode = this.createJsonNode(childValue, childKey, level + 1);
                    children.appendChild(childNode);
                });
            }
            
            node.appendChild(children);
        }
        
        return node;
    }

    getValueType(value) {
        if (value === null) return 'null';
        if (typeof value === 'boolean') return 'boolean';
        if (typeof value === 'number') return 'number';
        if (typeof value === 'string') return 'string';
        if (Array.isArray(value)) return 'array';
        if (typeof value === 'object') return 'object';
        return 'unknown';
    }

    formatValue(value, type) {
        switch (type) {
            case 'string':
                return value;
            case 'number':
                return value.toString();
            case 'boolean':
                return value.toString();
            case 'null':
                return 'null';
            default:
                return String(value);
        }
    }

    toggleNode(node) {
        const toggle = node.querySelector('.json-toggle');
        const children = node.querySelector('.json-children');
        
        if (!children) return;
        
        const isCollapsed = node.classList.contains('collapsed');
        
        if (isCollapsed) {
            node.classList.remove('collapsed');
            toggle.classList.remove('collapsed');
            toggle.classList.add('expanded');
        } else {
            node.classList.add('collapsed');
            toggle.classList.remove('expanded');
            toggle.classList.add('collapsed');
        }
    }

    showComparison() {
        console.log('showComparison called, selected files count:', this.selectedFiles.size);
        console.log('Selected files:', Array.from(this.selectedFiles));
        
        if (this.selectedFiles.size < 2) {
            console.warn('Not enough files selected for comparison');
            this.updateStatus('Please select at least 2 files for comparison');
            return;
        }
        
        console.log('Switching to comparison view...');
        this.singleView.style.display = 'none';
        this.compareView.style.display = 'flex';
        
        console.log('Rendering comparison...');
        this.renderComparison();
        
        console.log('Comparison view setup complete');
    }

    renderComparison() {
        console.log('renderComparison called');
        const compareContent = document.getElementById('compare-content');
        if (!compareContent) {
            console.error('Compare content element not found');
            return;
        }
        
        compareContent.innerHTML = '';
        
        const selectedFilesArray = Array.from(this.selectedFiles);
        console.log('Files selected for comparison:', selectedFilesArray);
        
        if (selectedFilesArray.length === 2) {
            console.log('Rendering two-file diff');
            // Two-file diff view
            this.renderTwoFileDiff(selectedFilesArray[0], selectedFilesArray[1], compareContent);
        } else if (selectedFilesArray.length > 2) {
            console.log('Rendering multi-file diff');
            // Multi-file diff comparison view
            this.renderMultiFileDiff(selectedFilesArray, compareContent);
        } else {
            console.log('Single file fallback');
            // Single file in compare mode (fallback)
            const fileInfo = this.files.get(selectedFilesArray[0]);
            const panel = this.createComparisonPanel(fileInfo);
            compareContent.appendChild(panel);
        }
        
        if (this.syncScroll) {
            console.log('Setting up synchronized scrolling');
            this.setupSyncScroll();
        }
        
        console.log('renderComparison completed');
    }

    renderMultiFileDiff(fileNames, container) {
        console.log('Rendering multi-file diff for files:', fileNames);
        
        // Limit to 4 files maximum
        if (fileNames.length > 4) {
            console.warn('Too many files selected. Limiting to first 4 files.');
            fileNames = fileNames.slice(0, 4);
        }

        // Get file objects and align their data
        const selectedFiles = fileNames.map(fileName => ({
            fileName,
            ...this.files.get(fileName)
        }));
        
        const alignedFiles = this.alignMultiFileData(selectedFiles);
        
        // The first aligned file becomes the primary reference
        const primaryFile = alignedFiles[0];
        const primaryText = this.formatJsonForComparison(primaryFile.data);
        
        console.log('Primary reference file:', primaryFile.fileName);
        console.log('Aligned data structure created');
        
        // Store debug info for multi-file comparison
        this.debugInfo = {
            comparison_type: 'multi_file',
            files: fileNames,
            primary_reference: primaryFile.fileName,
            original_data: {},
            sorted_data: {},
            formatted_text: {},
            preprocessed_text: {},
            diff_parts: {},
            settings: {
                sortArrays: this.sortArrays,
                ignoreLineEnds: this.ignoreLineEnds,
                ignoreWhitespace: this.ignoreWhitespace,
                ignorePunctuation: this.ignorePunctuation,
                ignoreCase: this.ignoreCase,
                normalizeArabic: this.normalizeArabic,
                inlineSubstrings: this.inlineSubstrings
            }
        };
        
    }

    renderTwoFileDiff(fileName1, fileName2, container) {
        
        // Store diff results
        diffResults.forEach(result => {
            this.debugInfo.diff_parts[result.fileName] = result.diff;
        });
    }

    renderTwoFileDiff(fileName1, fileName2, container) {
        console.log('Rendering two-file diff:', fileName1, 'vs', fileName2);
        
        const file1 = this.files.get(fileName1);
        const file2 = this.files.get(fileName2);
        
        if (!file1 || !file2) {
            console.error('Missing file data for comparison:', { file1: !!file1, file2: !!file2 });
            this.updateStatus('Error: Missing file data for comparison');
            return;
        }
        
        console.log('File1 data type:', typeof file1.data, 'Size:', file1.size);
        console.log('File2 data type:', typeof file2.data, 'Size:', file2.size);
        
        // Sort arrays if enabled
        let data1, data2;
        try {
            data1 = this.sortArrays ? this.sortJsonArrays(file1.data) : file1.data;
            data2 = this.sortArrays ? this.sortJsonArrays(file2.data) : file2.data;
            console.log('Data sorting completed. Array sorting enabled:', this.sortArrays);
        } catch (error) {
            console.error('Error during array sorting:', error);
            data1 = file1.data;
            data2 = file2.data;
        }
        
    // Convert to formatted strings with consistent spacing
    let text1, text2;
    try {
        text1 = this.formatJsonForComparison(data1);
        text2 = this.formatJsonForComparison(data2);
        console.log('JSON stringification completed. Text lengths:', text1.length, text2.length);
    } catch (error) {
        console.error('Error during JSON stringification:', error);
        this.updateStatus('Error: Failed to stringify JSON data');
        return;
    }

    console.log('Original text lengths:', text1.length, text2.length);

    // Store debug info before preprocessing
    try {
        this.debugInfo = {
            comparison_type: 'two_file',
            files: [fileName1, fileName2],
            original_data: {
                [fileName1]: file1.data,
                [fileName2]: file2.data
            },
            sorted_data: {
                [fileName1]: data1,
                [fileName2]: data2
            },
            formatted_text: {
                [fileName1]: text1,
                [fileName2]: text2
            },
            settings: {
                sortArrays: this.sortArrays,
                ignoreLineEnds: this.ignoreLineEnds,
                ignoreWhitespace: this.ignoreWhitespace,
                ignorePunctuation: this.ignorePunctuation,
                ignoreCase: this.ignoreCase,
                normalizeArabic: this.normalizeArabic,
                inlineSubstrings: this.inlineSubstrings
            }
        };
        console.log('Debug info structure created with files:', this.debugInfo.files);
        console.log('Original data keys:', Object.keys(this.debugInfo.original_data));
        console.log('Sorted data keys:', Object.keys(this.debugInfo.sorted_data));
    } catch (error) {
        console.error('Error creating debug info structure:', error);
        this.debugInfo = { error: 'Failed to create debug info: ' + error.message };
    }

    // Optional preprocessing for diff
    let preprocessed;
    try {
        preprocessed = this.preprocessForDiff(text1, text2);
        text1 = preprocessed.a;
        text2 = preprocessed.b;
        console.log('Preprocessing completed. New text lengths:', text1.length, text2.length);
    } catch (error) {
        console.error('Error during preprocessing:', error);
        // Continue with original text if preprocessing fails
        preprocessed = { a: text1, b: text2 };
    }
    
    console.log('Normalization settings:', {
        normalizeArabic: this.normalizeArabic,
        ignoreCase: this.ignoreCase,
        ignoreWhitespace: this.ignoreWhitespace
    });
    
    // Store preprocessed text in debug info
    try {
        if (!this.debugInfo) {
            console.error('Debug info is null - recreating');
            this.debugInfo = { error: 'Debug info was null during preprocessing' };
        }
        if (this.debugInfo && !this.debugInfo.error) {
            this.debugInfo.preprocessed_text = {
                [fileName1]: text1,
                [fileName2]: text2
            };
            console.log('Preprocessed text stored in debug info');
        }
    } catch (error) {
        console.error('Error storing preprocessed text:', error);
    }
        
    // Create diff
    let diff;
    try {
        console.log('Starting diff calculation with Diff.diffLines...');
        
        // Check if Diff library is available
        if (typeof Diff === 'undefined') {
            throw new Error('Diff library is not loaded');
        }
        
        if (!Diff.diffLines) {
            throw new Error('Diff.diffLines function is not available');
        }
        
        // Ensure we have valid text to compare
        if (typeof text1 !== 'string' || typeof text2 !== 'string') {
            throw new Error(`Invalid text types for diff: ${typeof text1}, ${typeof text2}`);
        }
        
        console.log('Text1 sample (first 100 chars):', text1.substring(0, 100));
        console.log('Text2 sample (first 100 chars):', text2.substring(0, 100));
        
        diff = Diff.diffLines(text1, text2);
        console.log('Diff calculation completed. Number of diff parts:', diff.length);
        
        // Log diff summary
        const summary = diff.reduce((acc, part) => {
            if (part.added) acc.added++;
            else if (part.removed) acc.removed++;
            else acc.unchanged++;
            return acc;
        }, { added: 0, removed: 0, unchanged: 0 });
        console.log('Diff summary:', summary);
        
        // Log first few diff parts for debugging
        console.log('First 3 diff parts:', diff.slice(0, 3).map(part => ({
            added: part.added,
            removed: part.removed,
            lines: part.value ? part.value.split('\n').length : 0,
            sample: part.value ? part.value.substring(0, 50) + '...' : 'empty'
        })));
        
    } catch (error) {
        console.error('Error during diff calculation:', error);
        this.updateStatus('Error: Failed to calculate differences - ' + error.message);
        return;
    }
    
    // Store diff in debug info
    try {
        if (!this.debugInfo) {
            console.error('Debug info is null - recreating for diff storage');
            this.debugInfo = { error: 'Debug info was null during diff storage' };
        }
        if (this.debugInfo && !this.debugInfo.error) {
            this.debugInfo.diff_parts = diff;
            console.log('Diff parts stored in debug info. Total parts:', diff.length);
        }
    } catch (error) {
        console.error('Error storing diff parts:', error);
    }
        
        // Create side-by-side panels
        try {
            console.log('Creating diff panels...');
            const leftPanel = this.createDiffPanel(fileName1, file1, diff, 'left');
            const rightPanel = this.createDiffPanel(fileName2, file2, diff, 'right');
            
            container.appendChild(leftPanel);
            container.appendChild(rightPanel);
            
            console.log('Diff panels created and added to container');
            this.updateStatus(`Comparison completed: ${fileName1} vs ${fileName2}`);
            
        } catch (error) {
            console.error('Error creating diff panels:', error);
            this.updateStatus('Error: Failed to create comparison panels');
        }
    }

    preprocessForDiff(a, b) {
        // Work line-by-line to preserve structure and line counts
        const normalize = (text) => {
            const lines = text.split('\n');
            const norm = lines.map((line) => {
                let s = line;
                if (this.ignoreLineEnds) {
                    s = s.replace(/^\s+|\s+$/g, '');
                }
                if (this.ignoreWhitespace) {
                    // Remove inner whitespace but keep characters order
                    s = s.replace(/\s+/g, '');
                }
                if (this.ignorePunctuation) {
                    s = s.replace(/[\p{P}\p{S}]/gu, '');
                }
                if (this.ignoreCase) {
                    s = s.toLowerCase();
                }
                
                // Always apply basic Arabic handling for mixed content
                // This helps even when normalize Arabic is not explicitly enabled
                const hasArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u.test(s);
                
                if (hasArabic) {
                    if (this.normalizeArabic) {
                        // Apply more comprehensive Arabic normalization
                        s = s.normalize('NFKC'); // Canonical normalization first
                        
                        // Remove Arabic diacritics/tashkeel for better matching
                        s = s.replace(/[\u064B-\u0652\u0670\u0640\u06E5\u06E6\u06E7\u06E8\u06EA\u06EB\u06EC\u06ED]/g, '');
                        
                        // Normalize Arabic letter variants more comprehensively
                        s = s.replace(/[إأآٱا]/g, 'ا'); // All alif forms
                        s = s.replace(/[ىيؠؽؾؿ]/g, 'ي'); // Ya and similar forms
                        s = s.replace(/[ةه]/g, 'ه'); // Ta marbuta and ha
                        s = s.replace(/[كک]/g, 'ك'); // Different kaf forms
                        s = s.replace(/[ض]/g, 'ض'); // Normalize dad
                        s = s.replace(/[ط]/g, 'ط'); // Normalize tah
                        s = s.replace(/[ظ]/g, 'ظ'); // Normalize zah
                        s = s.replace(/[غ]/g, 'غ'); // Normalize ghain
                        
                        // Remove extra spaces around Arabic text but preserve word boundaries
                        s = s.replace(/\s*([^\u0000-\u007F])\s*/g, '$1'); // Remove spaces around non-ASCII
                        s = s.replace(/\s+/g, ' '); // Normalize multiple spaces
                        
                        // Final normalization
                        s = s.normalize('NFKC');
                    } else {
                        // Basic Arabic normalization even when not explicitly enabled
                        s = s.normalize('NFC'); // Use composed form for better compatibility
                        
                        // Remove the most common Arabic diacritics that cause mismatches
                        s = s.replace(/[\u064B-\u0652\u0670]/g, '');
                        
                        // Basic letter normalization for common variants
                        s = s.replace(/[إأآا]/g, 'ا'); // Basic alif normalization
                        s = s.replace(/[ىي]/g, 'ي'); // Basic ya normalization
                        s = s.replace(/[ة]/g, 'ه'); // Ta marbuta to ha
                    }
                } else {
                    // Basic normalization for non-Arabic text
                    s = s.normalize('NFC'); // Use composed form for better compatibility
                }
                
                return s;
            });
            return norm.join('\n');
        };
        return { a: normalize(a), b: normalize(b) };
    }

    sortJsonArrays(obj) {
        if (Array.isArray(obj)) {
            // First pass: sort and process items
            const processedItems = obj.map(item => this.sortJsonArrays(item)).sort((a, b) => {
                // If both items have headlines, sort by headline text
                if (a && typeof a === 'object' && a.headline && 
                    b && typeof b === 'object' && b.headline) {
                    return a.headline.localeCompare(b.headline, 'ar', { numeric: true });
                }
                // Fallback to JSON string comparison
                const aStr = JSON.stringify(a);
                const bStr = JSON.stringify(b);
                return aStr.localeCompare(bStr);
            });

            // Second pass: normalize object structures for alignment
            if (processedItems.length > 0 && this.areAllObjects(processedItems)) {
                return this.normalizeObjectArray(processedItems);
            }
            
            return processedItems;
        } else if (obj && typeof obj === 'object') {
            // Sort object keys and recursively sort nested objects/arrays
            const sorted = {};
            // Always sort properties alphabetically for consistent comparison
            Object.keys(obj).sort().forEach(key => {
                sorted[key] = this.sortJsonArrays(obj[key]);
            });
            return sorted;
        }
        return obj;
    }

    // Helper function to check if all items in array are objects
    areAllObjects(items) {
        return items.every(item => item && typeof item === 'object' && !Array.isArray(item));
    }

    // Normalize array of objects for better alignment
    normalizeObjectArray(objects) {
        if (objects.length === 0) return objects;

        // Collect all unique property keys across all objects
        const allKeys = new Set();
        objects.forEach(obj => {
            Object.keys(obj).forEach(key => allKeys.add(key));
        });

        // Sort keys with special ordering: headline first, content second, then alphabetical
        const sortedKeys = Array.from(allKeys).sort((a, b) => {
            const priority = { 'headline': 0, 'content': 1 };
            const aPriority = priority[a] !== undefined ? priority[a] : 999;
            const bPriority = priority[b] !== undefined ? priority[b] : 999;
            
            if (aPriority !== bPriority) {
                return aPriority - bPriority;
            }
            return a.localeCompare(b);
        });

        // Normalize each object to have all keys in the same order
        return objects.map(obj => {
            const normalized = {};
            sortedKeys.forEach(key => {
                if (obj.hasOwnProperty(key)) {
                    normalized[key] = obj[key];
                } else {
                    // Add placeholder for missing properties to maintain alignment
                    normalized[key] = null;
                }
            });
            return normalized;
        });
    }

    // Custom JSON formatter that handles alignment placeholders
    formatJsonForComparison(obj) {
        return JSON.stringify(obj, (key, value) => {
            // Replace null placeholders with empty strings or minimal indicators
            if (value === null && key !== '' && typeof key === 'string') {
                // Check if this is a placeholder we added (not original null)
                // For now, keep as null but format nicely
                return null;
            }
            return value;
        }, 2).replace(/: null/g, ': null  '); // Add extra spaces for better alignment
    }

    // Align data across multiple files for better comparison
    alignMultiFileData(selectedFiles) {
        console.log('Aligning data across', selectedFiles.length, 'files');

        // First, sort arrays in each file if enabled
        const sortedFiles = selectedFiles.map(file => ({
            ...file,
            data: this.sortArrays ? this.sortJsonArrays(file.data) : file.data
        }));

        // If the root level is an array of objects, align those objects
        if (Array.isArray(sortedFiles[0].data) && sortedFiles[0].data.length > 0 && 
            typeof sortedFiles[0].data[0] === 'object') {
            return this.alignArrayObjects(sortedFiles);
        }

        return sortedFiles;
    }

    // Align array objects across multiple files
    alignArrayObjects(files) {
        console.log('Aligning array objects across files');

        // Collect all unique headlines across all files
        const allHeadlines = new Set();
        files.forEach(file => {
            if (Array.isArray(file.data)) {
                file.data.forEach(item => {
                    if (item && typeof item === 'object' && item.headline) {
                        allHeadlines.add(item.headline);
                    }
                });
            }
        });

        const sortedHeadlines = Array.from(allHeadlines).sort((a, b) => 
            a.localeCompare(b, 'ar', { numeric: true })
        );

        console.log('Found', sortedHeadlines.length, 'unique headlines');

        // Create aligned versions of each file
        const alignedFiles = files.map(file => {
            const alignedData = [];
            
            // Create a map of headlines to objects for this file
            const headlineMap = new Map();
            if (Array.isArray(file.data)) {
                file.data.forEach(item => {
                    if (item && typeof item === 'object' && item.headline) {
                        headlineMap.set(item.headline, item);
                    }
                });
            }

            // For each sorted headline, add the object or a placeholder
            sortedHeadlines.forEach(headline => {
                if (headlineMap.has(headline)) {
                    alignedData.push(headlineMap.get(headline));
                } else {
                    // Add placeholder object with null values
                    const placeholder = this.createPlaceholderObject(headline, files);
                    alignedData.push(placeholder);
                }
            });

            return {
                ...file,
                data: alignedData
            };
        });

        console.log('Alignment completed');
        return alignedFiles;
    }

    // Create a placeholder object with the same structure as other objects
    createPlaceholderObject(headline, files) {
        // Collect all possible keys from all objects in all files
        const allKeys = new Set(['headline']); // Always include headline
        
        files.forEach(file => {
            if (Array.isArray(file.data)) {
                file.data.forEach(item => {
                    if (item && typeof item === 'object') {
                        Object.keys(item).forEach(key => allKeys.add(key));
                    }
                });
            }
        });

        // Create placeholder with null values for all keys except headline
        const placeholder = {};
        Array.from(allKeys).sort((a, b) => {
            const priority = { 'headline': 0, 'content': 1 };
            const aPriority = priority[a] !== undefined ? priority[a] : 999;
            const bPriority = priority[b] !== undefined ? priority[b] : 999;
            
            if (aPriority !== bPriority) {
                return aPriority - bPriority;
            }
            return a.localeCompare(b);
        }).forEach(key => {
            if (key === 'headline') {
                placeholder[key] = `[Missing: ${headline}]`;
            } else {
                placeholder[key] = null;
            }
        });

        return placeholder;
    }

    createDiffPanel(fileName, fileInfo, diff, side) {
        const panel = document.createElement('div');
        panel.className = `compare-panel diff-panel`;
        
        const header = document.createElement('div');
        header.className = 'compare-panel-header';
        header.innerHTML = `
            <h4>${fileName}</h4>
            <div class="compare-panel-stats">${this.formatFileSize(fileInfo.size)}</div>
        `;
        panel.appendChild(header);
        
        const diffContainer = document.createElement('div');
        diffContainer.className = 'diff-container';
        
        const lines = this.processDiffForSide(diff, side);
        lines.forEach((line, index) => {
            const lineElement = this.createDiffLine(line, index + 1);
            diffContainer.appendChild(lineElement);
        });
        
        panel.appendChild(diffContainer);
        
        // Ensure proper height calculation
        setTimeout(() => {
            const containerHeight = panel.clientHeight - header.clientHeight;
            diffContainer.style.maxHeight = `${containerHeight}px`;
        }, 100);
        
        return panel;
    }

    processDiffForSide(diff, side) {
        console.log(`Processing diff for side: ${side}, total diff parts: ${diff.length}`);
        const lines = [];
        let leftLineNumber = 1;
        let rightLineNumber = 1;

        // For 'both' side (multi-file view), pass through as-is
        if (side === 'both') {
            diff.forEach(line => {
                lines.push({ content: line.content, type: line.type, lineNumber: line.lineNumber });
            });
            console.log(`Processed ${lines.length} lines for 'both' side`);
            return lines;
        }

        // Walk parts and pair removed+added blocks for inline tokenization
        for (let i = 0; i < diff.length; i++) {
            const part = diff[i];
            const next = diff[i + 1];

            // Helper to split lines safely
            const splitLines = (val) => {
                if (!val) return [];
                const arr = val.split('\n');
                if (arr[arr.length - 1] === '') arr.pop();
                return arr;
            };

            if (part && part.removed && next && next.added) {
                console.log(`Processing paired removed/added block at index ${i}`);
                const removedLines = splitLines(part.value);
                const addedLines = splitLines(next.value);
                const max = Math.max(removedLines.length, addedLines.length);
                console.log(`Paired block: ${removedLines.length} removed, ${addedLines.length} added lines`);
                
                for (let j = 0; j < max; j++) {
                    const ltxt = removedLines[j] ?? '';
                    const rtxt = addedLines[j] ?? '';
                    if (side === 'left') {
                        if (ltxt === '') {
                            lines.push({ content: '', type: 'empty', lineNumber: null });
                        } else {
                            lines.push({
                                content: ltxt,
                                type: 'modified',
                                lineNumber: leftLineNumber++,
                                __inlineTokens: this.buildInlineTokens(ltxt, rtxt, 'left')
                            });
                        }
                    } else { // right
                        if (rtxt === '') {
                            lines.push({ content: '', type: 'empty', lineNumber: null });
                        } else {
                            lines.push({
                                content: rtxt,
                                type: 'modified',
                                lineNumber: rightLineNumber++,
                                __inlineTokens: this.buildInlineTokens(ltxt, rtxt, 'right')
                            });
                        }
                    }
                }
                i++; // skip the paired added part
                continue;
            }

            // Non-paired parts: fall back to per-line handling
            console.log(`Processing non-paired part at index ${i}, type: ${part.added ? 'added' : part.removed ? 'removed' : 'unchanged'}`);
            const partLines = splitLines(part.value);
            console.log(`Non-paired part has ${partLines.length} lines`);
            
            partLines.forEach((line, lineIndex) => {
                if (part.added) {
                    if (side === 'left') {
                        lines.push({ content: '', type: 'empty', lineNumber: null });
                    } else {
                        lines.push({ content: line, type: 'added', lineNumber: rightLineNumber++ });
                    }
                } else if (part.removed) {
                    if (side === 'left') {
                        lines.push({ content: line, type: 'removed', lineNumber: leftLineNumber++ });
                    } else {
                        lines.push({ content: '', type: 'empty', lineNumber: null });
                    }
                } else {
                    lines.push({
                        content: line,
                        type: 'unchanged',
                        lineNumber: side === 'left' ? leftLineNumber++ : rightLineNumber++
                    });
                }
            });
        }

        console.log(`Processed ${lines.length} total lines for side ${side}`);
        return lines;
    }

    processMultiFileDiff(rawDiff, type) {
        console.log(`Processing multi-file diff of type: ${type}, raw diff parts: ${rawDiff.length}`);
        const lines = [];
        let lineNumber = 1;

        // Helper to split lines safely
        const splitLines = (val) => {
            if (!val) return [];
            const arr = val.split('\n');
            if (arr[arr.length - 1] === '') arr.pop();
            return arr;
        };

        rawDiff.forEach((part, partIndex) => {
            const partLines = splitLines(part.value);
            console.log(`Processing part ${partIndex}: ${part.added ? 'added' : part.removed ? 'removed' : 'unchanged'}, ${partLines.length} lines`);
            
            partLines.forEach((line, lineIndex) => {
                if (part.added) {
                    // Content that exists in secondary but not in primary
                    lines.push({
                        content: line,
                        type: 'secondary-only', // Will be styled with a distinct color (e.g., blue)
                        lineNumber: lineNumber++
                    });
                } else if (part.removed) {
                    // Content that exists in primary but not in secondary
                    lines.push({
                        content: line,
                        type: 'primary-only', // Will be styled with red
                        lineNumber: null // No line number since it doesn't exist in this file
                    });
                } else {
                    // Content that matches between primary and secondary
                    lines.push({
                        content: line,
                        type: 'matches-primary', // Will be styled with green
                        lineNumber: lineNumber++
                    });
                }
            });
        });

        console.log(`Processed ${lines.length} total lines for multi-file diff`);
        return lines;
    }

    createMultiFilePanel(fileName, fileInfo, diff, panelType, index) {
        console.log(`Creating multi-file panel: ${fileName}, type: ${panelType}, index: ${index}`);
        
        const panel = document.createElement('div');
        panel.className = `compare-panel multi-file-panel ${panelType}-panel`;
        
        const header = document.createElement('div');
        header.className = 'compare-panel-header';
        
        // Add visual indicator for panel type
        const typeIndicator = panelType === 'primary' ? 
            '<span class="panel-type-indicator primary">PRIMARY REFERENCE</span>' : 
            `<span class="panel-type-indicator secondary">COMPARED TO PRIMARY</span>`;
            
        header.innerHTML = `
            <h4>${fileName}</h4>
            ${typeIndicator}
            <div class="compare-panel-stats">${this.formatFileSize(fileInfo.size)}</div>
        `;
        panel.appendChild(header);
        
        const diffContainer = document.createElement('div');
        diffContainer.className = 'diff-container multi-file-diff-container';
        
        diff.forEach((line, index) => {
            const lineElement = this.createMultiFileLine(line, index + 1, panelType);
            diffContainer.appendChild(lineElement);
        });
        
        panel.appendChild(diffContainer);
        
        // Ensure proper height calculation
        setTimeout(() => {
            const containerHeight = panel.clientHeight - header.clientHeight;
            diffContainer.style.maxHeight = `${containerHeight}px`;
        }, 100);
        
        console.log(`Multi-file panel created for ${fileName} with ${diff.length} lines`);
        return panel;
    }

    createMultiFileLine(line, displayLineNumber, panelType) {
        const lineElement = document.createElement('div');
        lineElement.className = `diff-line multi-file-line ${line.type}`;
        
        const lineNumber = document.createElement('div');
        lineNumber.className = 'diff-line-number';
        lineNumber.textContent = line.lineNumber || '';
        
        const content = document.createElement('div');
        content.className = 'diff-line-content';
        
        if (line.content && line.content.trim()) {
            content.textContent = line.content;
        } else {
            content.innerHTML = '&nbsp;';
        }
        
        lineElement.appendChild(lineNumber);
        lineElement.appendChild(content);
        
        return lineElement;
    }

    createSimplifiedMultiFileContent(primaryText, diffResults) {
        console.log('Creating simplified multi-file content');
        
        const primaryLines = primaryText.split('\n');
        const annotatedLines = [];
        
        // Create a simplified line-based diff map
        const lineDiffMaps = {};
        diffResults.forEach(result => {
            lineDiffMaps[result.fileName] = this.createLineDiffMap(result.diff, primaryLines);
        });
        
        // Process each line and determine its status
        primaryLines.forEach((line, lineIndex) => {
            // Check which files differ at this line
            const differingFiles = [];
            Object.keys(lineDiffMaps).forEach(fileName => {
                const diffMap = lineDiffMaps[fileName];
                if (diffMap[lineIndex] && diffMap[lineIndex] !== 'equal') {
                    differingFiles.push({
                        fileName,
                        fileIndex: diffResults.find(r => r.fileName === fileName).fileIndex,
                        diffType: diffMap[lineIndex]
                    });
                }
            });
            
            // Determine the line type
            let lineType;
            if (differingFiles.length === 0) {
                lineType = 'universal'; // Present in all files
            } else if (differingFiles.length === 1) {
                lineType = `file${differingFiles[0].fileIndex}-diff`;
            } else {
                // Multiple files differ - create combined type
                const fileIndices = differingFiles.map(f => f.fileIndex).sort();
                lineType = fileIndices.map(i => `file${i}`).join('-') + '-diff';
            }
            
            const lineData = {
                content: line,
                type: lineType,
                lineNumber: lineIndex + 1,
                differingFiles: differingFiles
            };
            
            // Add character-level diffing for lines with differences (for substring highlighting)
            if (differingFiles.length > 0 && this.inlineSubstrings) {
                // Find the first differing file to do character-level comparison
                const firstDifferingFile = differingFiles[0];
                const diffResult = diffResults.find(r => r.fileName === firstDifferingFile.fileName);
                
                if (diffResult && diffResult.originalText) {
                    const secondaryLines = diffResult.originalText.split('\n');
                    if (secondaryLines[lineIndex]) {
                        // Do character-level diff for this specific line
                        lineData.__inlineTokens = this.buildInlineTokens(line, secondaryLines[lineIndex], 'left');
                    }
                }
            }
            
            annotatedLines.push(lineData);
        });
        
        console.log(`Simplified content created with ${annotatedLines.length} lines`);
        return annotatedLines;
    }

    createLineDiffMap(diff, primaryLines) {
        const map = {};
        let primaryLineIndex = 0;
        
        diff.forEach(part => {
            const partLines = part.value.split('\n');
            if (partLines[partLines.length - 1] === '') partLines.pop();
            
            if (part.removed) {
                // Lines that exist in primary but not in secondary
                partLines.forEach((line, index) => {
                    map[primaryLineIndex + index] = 'removed';
                });
                primaryLineIndex += partLines.length;
            } else if (part.added) {
                // Lines that exist in secondary but not in primary - skip for primary mapping
                // These don't affect the primary line indexing
            } else {
                // Equal lines
                partLines.forEach((line, index) => {
                    map[primaryLineIndex + index] = 'equal';
                });
                primaryLineIndex += partLines.length;
            }
        });
        
        return map;
    }

    createMultiFilePrimaryPanel(fileData, simplifiedContent) {
        console.log(`Creating primary panel for: ${fileData.fileName}`);
        
        const panel = document.createElement('div');
        panel.className = 'compare-panel multi-file-panel primary-panel';
        
        const header = document.createElement('div');
        header.className = 'compare-panel-header';
        header.innerHTML = `
            <h4>${fileData.fileName}</h4>
            <span class="panel-type-indicator primary">PRIMARY REFERENCE</span>
            <div class="compare-panel-stats">${this.formatFileSize(fileData.fileInfo.size)}</div>
        `;
        panel.appendChild(header);
        
        const diffContainer = document.createElement('div');
        diffContainer.className = 'diff-container multi-file-diff-container primary-container';
        
        // Create lines directly from simplified content
        simplifiedContent.forEach((lineData, index) => {
            const lineElement = this.createSimplifiedPrimaryLine(lineData, index + 1);
            diffContainer.appendChild(lineElement);
        });
        
        panel.appendChild(diffContainer);
        
        setTimeout(() => {
            const containerHeight = panel.clientHeight - header.clientHeight;
            diffContainer.style.maxHeight = `${containerHeight}px`;
        }, 100);
        
        return panel;
    }

    createSimplifiedPrimaryLine(lineData, displayLineNumber) {
        const lineElement = document.createElement('div');
        lineElement.className = `diff-line multi-file-line ${lineData.type}`;
        lineElement.dataset.lineNumber = displayLineNumber;
        
        const lineNumber = document.createElement('div');
        lineNumber.className = 'diff-line-number';
        lineNumber.textContent = lineData.lineNumber;
        
        const content = document.createElement('div');
        content.className = 'diff-line-content';
        content.dataset.differingFiles = JSON.stringify(lineData.differingFiles);
        
        // Use inline tokens for substring highlighting if available
        if (lineData.__inlineTokens && this.inlineSubstrings) {
            content.innerHTML = '';
            lineData.__inlineTokens.forEach(tok => {
                const span = document.createElement('span');
                span.textContent = tok.value;
                if (tok.added) span.className = 'tok-added';
                else if (tok.removed) span.className = 'tok-removed';
                else span.className = 'tok-eq';
                content.appendChild(span);
            });
        } else {
            content.textContent = lineData.content || '';
        }
        
        if (!lineData.content || !lineData.content.trim()) {
            content.innerHTML = '&nbsp;';
        }
        
        lineElement.appendChild(lineNumber);
        lineElement.appendChild(content);
        
        return lineElement;
    }

    convertDiffToSimpleLines(diff, fileIndex, primaryText) {
        const lines = [];
        let lineNumber = 1;
        
        const primaryLines = primaryText ? primaryText.split('\n') : [];
        
        diff.forEach(part => {
            const content = part.value || '';
            const contentLines = content.split('\n');
            
            // Process each line from the diff part
            for (let i = 0; i < contentLines.length; i++) {
                const line = contentLines[i];
                
                // Skip empty lines at the end (except the last one if it's the final part)
                if (i === contentLines.length - 1 && line === '' && contentLines.length > 1) {
                    continue;
                }
                
                const lineData = {
                    content: line,
                    type: part.added ? 'addition' : (part.removed ? 'removal' : 'equal'),
                    lineNumber: lineNumber++,
                    fileIndex: fileIndex
                };
                
                // Add character-level diffing for non-equal lines (for substring highlighting)
                if (lineData.type !== 'equal' && this.inlineSubstrings && primaryLines.length > 0) {
                    const correspondingPrimaryLine = primaryLines[lineNumber - 2]; // -2 because lineNumber is already incremented
                    if (correspondingPrimaryLine) {
                        lineData.__inlineTokens = this.buildInlineTokens(correspondingPrimaryLine, line, 'right');
                    }
                }
                
                lines.push(lineData);
            }
        });
        
        return lines;
    }

    createSimpleSecondaryLine(lineData, displayLineNumber, fileIndex) {
        const lineElement = document.createElement('div');
        lineElement.className = `diff-line multi-file-line ${lineData.type}`;
        lineElement.dataset.lineNumber = displayLineNumber;
        lineElement.dataset.fileIndex = fileIndex;
        
        const lineNumber = document.createElement('div');
        lineNumber.className = 'diff-line-number';
        lineNumber.textContent = lineData.lineNumber;
        
        const content = document.createElement('div');
        content.className = 'diff-line-content';
        
        // Use inline tokens for substring highlighting if available
        if (lineData.__inlineTokens && this.inlineSubstrings) {
            content.innerHTML = '';
            lineData.__inlineTokens.forEach(tok => {
                const span = document.createElement('span');
                span.textContent = tok.value;
                if (tok.added) span.className = 'tok-added';
                else if (tok.removed) span.className = 'tok-removed';
                else span.className = 'tok-eq';
                content.appendChild(span);
            });
        } else {
            content.textContent = lineData.content || '';
        }
        
        if (!lineData.content || !lineData.content.trim()) {
            content.innerHTML = '&nbsp;';
        }
        
        lineElement.appendChild(lineNumber);
        lineElement.appendChild(content);
        
        return lineElement;
    }

    createMultiFileSecondaryPanel(fileData, diffResult, fileIndex, primaryText) {
        console.log(`Creating secondary panel for: ${fileData.fileName}, index: ${fileIndex}`);
        
        const panel = document.createElement('div');
        panel.className = `compare-panel multi-file-panel secondary-panel file${fileIndex}-panel`;
        
        const header = document.createElement('div');
        header.className = 'compare-panel-header';
        header.innerHTML = `
            <h4>${fileData.fileName}</h4>
            <span class="panel-type-indicator secondary">COMPARED TO PRIMARY</span>
            <div class="compare-panel-stats">${this.formatFileSize(fileData.fileInfo.size)}</div>
        `;
        panel.appendChild(header);
        
        const diffContainer = document.createElement('div');
        diffContainer.className = `diff-container multi-file-diff-container secondary-container file${fileIndex}-container`;
        
        // Use simplified line-based processing for secondary panels
        const lines = this.convertDiffToSimpleLines(diffResult.diff, fileIndex, primaryText);
        lines.forEach((line, index) => {
            const lineElement = this.createSimpleSecondaryLine(line, index + 1, fileIndex);
            diffContainer.appendChild(lineElement);
        });
        
        panel.appendChild(diffContainer);
        
        setTimeout(() => {
            const containerHeight = panel.clientHeight - header.clientHeight;
            diffContainer.style.maxHeight = `${containerHeight}px`;
        }, 100);
        
        return panel;
    }

    convertAnnotatedContentToLines(annotatedContent) {
        const lines = [];
        let currentLine = [];
        let lineNumber = 1;
        
        annotatedContent.forEach(item => {
            if (item.char === '\n') {
                lines.push({
                    content: currentLine,
                    lineNumber: lineNumber++
                });
                currentLine = [];
            } else {
                currentLine.push(item);
            }
        });
        
        // Add final line if it doesn't end with newline
        if (currentLine.length > 0) {
            lines.push({
                content: currentLine,
                lineNumber: lineNumber
            });
        }
        
        return lines;
    }

    convertSecondaryDiffToLines(diff, fileIndex) {
        const lines = [];
        let currentLine = [];
        let lineNumber = 1;
        
        diff.forEach(part => {
            if (!part.removed) { // Skip content that doesn't exist in this file
                const chars = part.value.split('');
                chars.forEach(char => {
                    if (char === '\n') {
                        lines.push({
                            content: currentLine,
                            lineNumber: lineNumber++,
                            type: part.added ? 'added' : 'equal'
                        });
                        currentLine = [];
                    } else {
                        currentLine.push({
                            char,
                            type: part.added ? 'added' : 'equal'
                        });
                    }
                });
            }
        });
        
        // Add final line
        if (currentLine.length > 0) {
            lines.push({
                content: currentLine,
                lineNumber: lineNumber,
                type: 'equal'
            });
        }
        
        return lines;
    }

    createMultiFilePrimaryLine(line, displayLineNumber) {
        const lineElement = document.createElement('div');
        lineElement.className = 'diff-line multi-file-line primary-line';
        lineElement.dataset.lineNumber = displayLineNumber;
        
        const lineNumber = document.createElement('div');
        lineNumber.className = 'diff-line-number';
        lineNumber.textContent = line.lineNumber;
        
        const content = document.createElement('div');
        content.className = 'diff-line-content';
        
        // Create tokens for each character/group
        line.content.forEach((item, index) => {
            const token = document.createElement('span');
            token.className = `multi-token ${item.type}`;
            token.textContent = item.char;
            token.dataset.position = item.position;
            token.dataset.differingFiles = JSON.stringify(item.differingFiles);
            
            content.appendChild(token);
        });
        
        if (line.content.length === 0) {
            content.innerHTML = '&nbsp;';
        }
        
        lineElement.appendChild(lineNumber);
        lineElement.appendChild(content);
        
        return lineElement;
    }

    createMultiFileSecondaryLine(line, displayLineNumber, fileIndex) {
        const lineElement = document.createElement('div');
        lineElement.className = `diff-line multi-file-line secondary-line file${fileIndex}-line`;
        lineElement.dataset.lineNumber = displayLineNumber;
        lineElement.dataset.fileIndex = fileIndex;
        
        const lineNumber = document.createElement('div');
        lineNumber.className = 'diff-line-number';
        lineNumber.textContent = line.lineNumber;
        
        const content = document.createElement('div');
        content.className = 'diff-line-content';
        
        // Create tokens for each character
        line.content.forEach(item => {
            const token = document.createElement('span');
            token.className = `multi-token ${item.type === 'equal' ? 'universal' : `file${fileIndex}-diff`}`;
            token.textContent = item.char;
            
            content.appendChild(token);
        });
        
        if (line.content.length === 0) {
            content.innerHTML = '&nbsp;';
        }
        
        lineElement.appendChild(lineNumber);
        lineElement.appendChild(content);
        
        return lineElement;
    }

    setupMultiFileHoverInteractions(container) {
        console.log('Setting up simplified multi-file hover interactions');
        
        const primaryLines = container.querySelectorAll('.primary-panel .diff-line');
        
        primaryLines.forEach(line => {
            const content = line.querySelector('.diff-line-content');
            
            content.addEventListener('mouseenter', (e) => {
                const differingFiles = JSON.parse(e.target.dataset.differingFiles || '[]');
                
                if (differingFiles.length > 0) {
                    // Add hover highlight to this line
                    line.classList.add('hover-highlight');
                    
                    // Highlight corresponding lines in secondary panels (simplified)
                    const lineNumber = line.dataset.lineNumber;
                    differingFiles.forEach(fileInfo => {
                        const filePanel = container.querySelector(`.file${fileInfo.fileIndex}-panel`);
                        if (filePanel) {
                            const correspondingLine = filePanel.querySelector(`[data-line-number="${lineNumber}"]`);
                            if (correspondingLine) {
                                correspondingLine.classList.add('hover-highlight');
                            }
                        }
                    });
                }
            });
            
            content.addEventListener('mouseleave', (e) => {
                // Remove all hover highlights
                container.querySelectorAll('.hover-highlight').forEach(el => {
                    el.classList.remove('hover-highlight');
                });
            });
        });
        
        console.log(`Simplified hover interactions setup for ${primaryLines.length} primary lines`);
    }

    buildInlineTokens(leftText, rightText, side) {
        // For Arabic text and complex scripts, use more granular character-level diffing
        const hasArabic = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u.test(leftText + rightText);
        
        // Apply minimal preprocessing to improve matching
        let processedLeft = leftText;
        let processedRight = rightText;
        
        if (this.ignoreCase) {
            processedLeft = processedLeft.toLowerCase();
            processedRight = processedRight.toLowerCase();
        }
        
        // For Arabic text with normalization enabled, apply basic normalization
        if (hasArabic && this.normalizeArabic) {
            const normalizeArabic = (text) => {
                return text
                    .normalize('NFKC')
                    .replace(/[\u064B-\u0652]/g, '') // Remove common diacritics
                    .replace(/\u0622/g, '\u0627') // Alif with madda to alif
                    .replace(/\u0623/g, '\u0627') // Alif with hamza above to alif
                    .replace(/\u0625/g, '\u0627') // Alif with hamza below to alif
                    .replace(/\u0629/g, '\u0647') // Taa marbouta to haa
                    .replace(/\u0649/g, '\u064A'); // Alif maksura to yaa
            };
            processedLeft = normalizeArabic(processedLeft);
            processedRight = normalizeArabic(processedRight);
        }
        
        // Always use character-level diffing for inline tokens to get precise highlighting
        const tokens = Diff.diffChars(processedLeft, processedRight);
        
        // For simpler mapping back to original text, track positions in both processed and original
        const out = [];
        let originalLeftPos = 0;
        let originalRightPos = 0;
        
        for (const token of tokens) {
            const tokenValue = token.value;
            
            if (side === 'left') {
                if (token.added) {
                    // Text exists only in right; advance right position but don't add to left output
                    originalRightPos += this.findOriginalLength(rightText, originalRightPos, tokenValue);
                    continue;
                } else if (token.removed) {
                    // Extract corresponding original text from left
                    const originalLength = this.findOriginalLength(leftText, originalLeftPos, tokenValue);
                    const originalValue = leftText.substr(originalLeftPos, originalLength);
                    out.push({ value: originalValue, removed: true });
                    originalLeftPos += originalLength;
                } else {
                    // Equal text - extract from left
                    const originalLength = this.findOriginalLength(leftText, originalLeftPos, tokenValue);
                    const originalValue = leftText.substr(originalLeftPos, originalLength);
                    out.push({ value: originalValue });
                    originalLeftPos += originalLength;
                    originalRightPos += this.findOriginalLength(rightText, originalRightPos, tokenValue);
                }
            } else { // right side
                if (token.removed) {
                    // Text exists only in left; advance left position but don't add to right output
                    originalLeftPos += this.findOriginalLength(leftText, originalLeftPos, tokenValue);
                    continue;
                } else if (token.added) {
                    // Extract corresponding original text from right
                    const originalLength = this.findOriginalLength(rightText, originalRightPos, tokenValue);
                    const originalValue = rightText.substr(originalRightPos, originalLength);
                    out.push({ value: originalValue, added: true });
                    originalRightPos += originalLength;
                } else {
                    // Equal text - extract from right
                    const originalLength = this.findOriginalLength(rightText, originalRightPos, tokenValue);
                    const originalValue = rightText.substr(originalRightPos, originalLength);
                    out.push({ value: originalValue });
                    originalLeftPos += this.findOriginalLength(leftText, originalLeftPos, tokenValue);
                    originalRightPos += originalLength;
                }
            }
        }
        
        return out;
    }

    // Helper function to find the original text length that corresponds to processed text
    findOriginalLength(originalText, startPos, processedValue) {
        if (!this.ignoreCase && (!this.normalizeArabic || !/[\u0600-\u06FF]/.test(originalText))) {
            // No processing applied, length should match
            return processedValue.length;
        }
        
        let processedSoFar = '';
        let originalLength = 0;
        
        while (processedSoFar.length < processedValue.length && startPos + originalLength < originalText.length) {
            const char = originalText[startPos + originalLength];
            let processedChar = char;
            
            if (this.ignoreCase) {
                processedChar = processedChar.toLowerCase();
            }
            
            if (this.normalizeArabic && /[\u0600-\u06FF]/.test(char)) {
                processedChar = processedChar
                    .normalize('NFKC')
                    .replace(/[\u064B-\u0652]/g, '')
                    .replace(/\u0622/g, '\u0627')
                    .replace(/\u0623/g, '\u0627')
                    .replace(/\u0625/g, '\u0627')
                    .replace(/\u0629/g, '\u0647')
                    .replace(/\u0649/g, '\u064A');
            }
            
            processedSoFar += processedChar;
            originalLength++;
        }
        
        return originalLength;
    }

    createDiffLine(line, displayLineNumber) {
        const lineElement = document.createElement('div');
        lineElement.className = `diff-line ${line.type}`;
        
        const lineNumber = document.createElement('div');
        lineNumber.className = 'diff-line-number';
        lineNumber.textContent = line.lineNumber || '';
        
        const content = document.createElement('div');
        content.className = 'diff-line-content';
        if (line.__inlineTokens && this.inlineSubstrings) {
            // Render tokenized spans
            content.innerHTML = '';
            line.__inlineTokens.forEach(tok => {
                const span = document.createElement('span');
                span.textContent = tok.value;
                if (tok.added) span.className = 'tok-added';
                else if (tok.removed) span.className = 'tok-removed';
                else span.className = 'tok-eq';
                content.appendChild(span);
            });
        } else {
            if (line.content && line.content.trim()) {
                content.textContent = line.content;
            } else {
                content.innerHTML = '&nbsp;';
            }
        }
        
        lineElement.appendChild(lineNumber);
        lineElement.appendChild(content);
        
        return lineElement;
    }

    setupSyncScroll() {
        const panels = document.querySelectorAll('.diff-container');
        
        if (panels.length < 2 || !this.syncScroll) return;
        
        // Remove existing listeners from all panels
        panels.forEach(panel => {
            if (panel.syncScrollHandler) {
                panel.removeEventListener('scroll', panel.syncScrollHandler);
            }
        });
        
        // Create scroll handlers for all panels
        panels.forEach((currentPanel, currentIndex) => {
            let scrollTimeout;
            
            currentPanel.syncScrollHandler = () => {
                if (currentPanel.isScrolling) return;
                
                clearTimeout(scrollTimeout);
                
                // Sync all other panels to this panel's scroll position
                panels.forEach((otherPanel, otherIndex) => {
                    if (otherIndex !== currentIndex) {
                        otherPanel.isScrolling = true;
                        otherPanel.scrollTop = currentPanel.scrollTop;
                    }
                });
                
                scrollTimeout = setTimeout(() => {
                    panels.forEach(panel => {
                        panel.isScrolling = false;
                    });
                }, 100);
            };
            
            currentPanel.addEventListener('scroll', currentPanel.syncScrollHandler, { passive: true });
        });
    }

    createComparisonPanel(fileInfo) {
        const panel = document.createElement('div');
        panel.className = 'compare-panel';
        
        panel.innerHTML = `
            <div class="compare-panel-header">
                <h4>${fileInfo.name}</h4>
                <div class="compare-panel-stats">${this.formatFileSize(fileInfo.size)}</div>
            </div>
        `;
        
        // Create JSON tree for comparison
        const treeContainer = document.createElement('div');
        treeContainer.className = 'compare-json-tree';
        
        const tree = this.createJsonTree(fileInfo.data);
        treeContainer.appendChild(tree);
        panel.appendChild(treeContainer);
        
        return panel;
    }

    closeComparison() {
        this.showSingleView();
    }

    exportDebugInfo() {
        if (!this.debugInfo) {
            alert('No comparison data available. Please run a comparison first.');
            return;
        }

        // Ensure we have complete debug info
        const debugData = {
            timestamp: new Date().toISOString(),
            app_version: '1.0',
            ...this.debugInfo
        };
        
        // Log what we're exporting for debugging
        console.log('Exporting debug info:');
        console.log('- Comparison type:', debugData.comparison_type);
        console.log('- Files:', debugData.files);
        console.log('- Has original_data:', !!debugData.original_data && Object.keys(debugData.original_data).length > 0);
        console.log('- Has sorted_data:', !!debugData.sorted_data && Object.keys(debugData.sorted_data).length > 0);
        console.log('- Has formatted_text:', !!debugData.formatted_text && Object.keys(debugData.formatted_text).length > 0);
        console.log('- Has preprocessed_text:', !!debugData.preprocessed_text && Object.keys(debugData.preprocessed_text).length > 0);
        console.log('- Has diff_parts:', !!debugData.diff_parts && (Array.isArray(debugData.diff_parts) ? debugData.diff_parts.length : 'non-array'));
        console.log('- Settings:', debugData.settings);

        const dataStr = JSON.stringify(debugData, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `json-browser-debug-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.updateStatus('Debug info exported successfully');
    }

    formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    updateStatus(message) {
        this.statusText.textContent = message;
    }

    initializeTheme() {
        // Check for saved theme preference or default to 'light'
        const savedTheme = localStorage.getItem('json-browser-theme') || 'light';
        this.setTheme(savedTheme);
    }

    toggleTheme() {
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        this.setTheme(newTheme);
    }

    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('json-browser-theme', theme);
        
        // Update theme toggle button
        this.themeToggleBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
        this.themeToggleBtn.title = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
    }
}

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    console.log('DOM loaded, initializing JSONBrowser...');
    try {
        new JSONBrowser();
        console.log('JSONBrowser initialized successfully');
    } catch (error) {
        console.error('Error initializing JSONBrowser:', error);
    }
});
