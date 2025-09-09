class JSONBrowser {
    constructor() {
        this.files = new Map(); // Store file data
        this.selectedFiles = new Set(); // Track selected files for comparison
        this.activeTab = null;
    this.syncScroll = true; // Enable synchronized scrolling
    this.sortArrays = true; // Enable array sorting for diff
    this.ignoreWhitespace = false; // Ignore inner whitespace within lines
    this.ignoreLineEnds = false; // Ignore leading/trailing whitespace per line
    this.ignorePunctuation = false; // Ignore punctuation differences in diff
        
        this.initializeElements();
        this.attachEventListeners();
        this.updateStatus('Ready to load JSON files');
    }

    initializeElements() {
        // Get DOM elements
        this.dropZone = document.getElementById('drop-zone');
        this.fileInput = document.getElementById('file-input');
        this.tabsContainer = document.getElementById('tabs-container');
        this.tabsList = document.getElementById('tabs-list');
        this.scrollLeftBtn = document.getElementById('scroll-left');
        this.scrollRightBtn = document.getElementById('scroll-right');
        this.selectionCount = document.getElementById('selection-count');
        this.compareBtn = document.getElementById('compare-btn');
        this.clearAllBtn = document.getElementById('clear-all-btn');
        this.themeToggleBtn = document.getElementById('theme-toggle-btn');
        this.contentArea = document.getElementById('content-area');
        this.singleView = document.getElementById('single-view');
        this.compareView = document.getElementById('compare-view');
        this.closeCompareBtn = document.getElementById('close-compare-btn');
    this.sortArraysCheckbox = document.getElementById('sort-arrays');
    this.ignoreWhitespaceCheckbox = document.getElementById('ignore-whitespace');
    this.ignoreLineEndsCheckbox = document.getElementById('ignore-line-ends');
    this.ignorePunctuationCheckbox = document.getElementById('ignore-punctuation');
        this.syncScrollCheckbox = document.getElementById('sync-scroll');
        this.statusText = document.getElementById('status-text');
    }

    attachEventListeners() {
        // Drop zone events
        this.dropZone.addEventListener('click', () => this.fileInput.click());
        this.dropZone.addEventListener('dragover', this.handleDragOver.bind(this));
        this.dropZone.addEventListener('dragleave', this.handleDragLeave.bind(this));
        this.dropZone.addEventListener('drop', this.handleDrop.bind(this));

        // File input
        this.fileInput.addEventListener('change', this.handleFileSelect.bind(this));

        // Header buttons
        this.compareBtn.addEventListener('click', this.showComparison.bind(this));
        this.clearAllBtn.addEventListener('click', this.clearAll.bind(this));
        this.themeToggleBtn.addEventListener('click', this.toggleTheme.bind(this));
        this.closeCompareBtn.addEventListener('click', this.closeComparison.bind(this));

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

        // Initialize theme
        this.initializeTheme();

        // Initialize highlight.js
        if (typeof hljs !== 'undefined') {
            hljs.highlightAll();
        }
    }

    handleDragOver(e) {
        e.preventDefault();
        this.dropZone.classList.add('drag-over');
    }

    handleDragLeave(e) {
        e.preventDefault();
        this.dropZone.classList.remove('drag-over');
    }

    handleDrop(e) {
        e.preventDefault();
        this.dropZone.classList.remove('drag-over');
        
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
                formattedContent: JSON.stringify(jsonData, null, 2)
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
            return;
        }

        this.hideDropZone();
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
        
        const container = document.getElementById('single-json-content');
        container.innerHTML = '';
        
        // Create custom JSON tree
        const treeElement = this.createJsonTree(fileInfo.data);
        container.appendChild(treeElement);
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
        if (this.selectedFiles.size < 2) return;
        
        this.singleView.style.display = 'none';
        this.compareView.style.display = 'flex';
        this.renderComparison();
    }

    renderComparison() {
        const compareContent = document.getElementById('compare-content');
        compareContent.innerHTML = '';
        
        const selectedFilesArray = Array.from(this.selectedFiles);
        
        if (selectedFilesArray.length === 2) {
            // Two-file diff view
            this.renderTwoFileDiff(selectedFilesArray[0], selectedFilesArray[1], compareContent);
        } else if (selectedFilesArray.length > 2) {
            // Multi-file diff comparison view
            this.renderMultiFileDiff(selectedFilesArray, compareContent);
        } else {
            // Single file in compare mode (fallback)
            const fileInfo = this.files.get(selectedFilesArray[0]);
            const panel = this.createComparisonPanel(fileInfo);
            compareContent.appendChild(panel);
        }
        
        if (this.syncScroll) {
            this.setupSyncScroll();
        }
    }

    renderMultiFileDiff(fileNames, container) {
        // Create a reference baseline from the first file
        const baseFile = this.files.get(fileNames[0]);
    const baseData = this.sortArrays ? this.sortJsonArrays(baseFile.data) : baseFile.data;
    let baseText = JSON.stringify(baseData, null, 2);
        
        fileNames.forEach((fileName, index) => {
            const fileInfo = this.files.get(fileName);
            const currentData = this.sortArrays ? this.sortJsonArrays(fileInfo.data) : fileInfo.data;
            let currentText = JSON.stringify(currentData, null, 2);
            
            let diff;
            if (index === 0) {
                // First file is the baseline - show as unchanged
                const lines = currentText.split('\n');
                diff = lines.map((line, lineIndex) => ({
                    type: 'unchanged',
                    content: line,
                    lineNumber: lineIndex + 1
                }));
            } else {
                // Compare against baseline
                ({ a: baseText, b: currentText } = this.preprocessForDiff(baseText, currentText));
                diff = Diff.diffLines(baseText, currentText);
            }
            
            const panel = this.createDiffPanel(fileName, fileInfo, diff, index === 0 ? 'both' : 'right');
            container.appendChild(panel);
        });
    }

    renderTwoFileDiff(fileName1, fileName2, container) {
        const file1 = this.files.get(fileName1);
        const file2 = this.files.get(fileName2);
        
        // Sort arrays if enabled
        const data1 = this.sortArrays ? this.sortJsonArrays(file1.data) : file1.data;
        const data2 = this.sortArrays ? this.sortJsonArrays(file2.data) : file2.data;
        
    // Convert to formatted strings
    let text1 = JSON.stringify(data1, null, 2);
    let text2 = JSON.stringify(data2, null, 2);

    // Optional preprocessing for diff
    ({ a: text1, b: text2 } = this.preprocessForDiff(text1, text2));
        
    // Create diff
    const diff = Diff.diffLines(text1, text2);
        
        // Create side-by-side panels
        const leftPanel = this.createDiffPanel(fileName1, file1, diff, 'left');
        const rightPanel = this.createDiffPanel(fileName2, file2, diff, 'right');
        
        container.appendChild(leftPanel);
        container.appendChild(rightPanel);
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
                return s;
            });
            return norm.join('\n');
        };
        return { a: normalize(a), b: normalize(b) };
    }

    sortJsonArrays(obj) {
        if (Array.isArray(obj)) {
            // Sort array elements and recursively sort nested objects/arrays
            return obj.map(item => this.sortJsonArrays(item)).sort((a, b) => {
                const aStr = JSON.stringify(a);
                const bStr = JSON.stringify(b);
                return aStr.localeCompare(bStr);
            });
        } else if (obj && typeof obj === 'object') {
            // Sort object keys and recursively sort nested objects/arrays
            const sorted = {};
            Object.keys(obj).sort().forEach(key => {
                sorted[key] = this.sortJsonArrays(obj[key]);
            });
            return sorted;
        }
        return obj;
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
        const lines = [];
        let leftLineNumber = 1;
        let rightLineNumber = 1;
        
        // For 'both' side (multi-file view), treat it as unchanged content
        if (side === 'both') {
            diff.forEach(line => {
                lines.push({
                    content: line.content,
                    type: line.type,
                    lineNumber: line.lineNumber
                });
            });
            return lines;
        }
        
        diff.forEach(part => {
            const partLines = part.value.split('\n');
            // Remove last empty line if it exists
            if (partLines[partLines.length - 1] === '') {
                partLines.pop();
            }
            
            partLines.forEach(line => {
                if (part.added) {
                    if (side === 'left') {
                        // Empty line on left for additions
                        lines.push({
                            content: '',
                            type: 'empty',
                            lineNumber: null
                        });
                    } else {
                        // Added line on right
                        lines.push({
                            content: line,
                            type: 'added',
                            lineNumber: rightLineNumber++
                        });
                    }
                } else if (part.removed) {
                    if (side === 'left') {
                        // Removed line on left
                        lines.push({
                            content: line,
                            type: 'removed',
                            lineNumber: leftLineNumber++
                        });
                    } else {
                        // Empty line on right for removals
                        lines.push({
                            content: '',
                            type: 'empty',
                            lineNumber: null
                        });
                    }
                } else {
                    // Unchanged line on both sides
                    lines.push({
                        content: line,
                        type: 'unchanged',
                        lineNumber: side === 'left' ? leftLineNumber++ : rightLineNumber++
                    });
                }
            });
        });
        
        return lines;
    }

    createDiffLine(line, displayLineNumber) {
        const lineElement = document.createElement('div');
        lineElement.className = `diff-line ${line.type}`;
        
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
    new JSONBrowser();
});
