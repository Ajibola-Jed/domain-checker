// JEX Domain Checker - Domain Input Handler
class DomainInput {
    constructor(options = {}) {
        this.options = {
            inputSelector: '#domainInput',
            searchButtonSelector: '#searchBtn',
            bulkInputSelector: '#bulkInput',
            bulkSearchButtonSelector: '#bulkSearchBtn',
            suggestionContainerSelector: '#suggestions',
            validationStatusSelector: '#validationStatus',
            onSearch: null,
            onValidationChange: null,
            enableSuggestions: true,
            enableValidation: true,
            popularTLDs: ['.com', '.net', '.org', '.io', '.co', '.ai', '.app', '.dev'],
            maxSuggestions: 8,
            ...options
        };

        this.currentInput = '';
        this.suggestions = [];
        this.isValidating = false;
        this.validationTimeout = null;
        this.searchHistory = this.getSearchHistory();
        this.currentMode = 'single'; // single, bulk, generator

        this.init();
    }

    init() {
        this.bindElements();
        this.attachEventListeners();
        this.loadSearchHistory();
    }

    bindElements() {
        this.domainInput = document.querySelector(this.options.inputSelector);
        this.searchButton = document.querySelector(this.options.searchButtonSelector);
        this.bulkInput = document.querySelector(this.options.bulkInputSelector);
        this.bulkSearchButton = document.querySelector(this.options.bulkSearchButtonSelector);
        this.suggestionContainer = document.querySelector(this.options.suggestionContainerSelector);
        this.validationStatus = document.querySelector(this.options.validationStatusSelector);
    }

    attachEventListeners() {
        // Single domain input events
        if (this.domainInput) {
            this.domainInput.addEventListener('input', (e) => this.handleInput(e));
            this.domainInput.addEventListener('keydown', (e) => this.handleKeyDown(e));
            this.domainInput.addEventListener('focus', () => this.handleFocus());
            this.domainInput.addEventListener('blur', () => this.handleBlur());
        }

        // Search button events
        if (this.searchButton) {
            this.searchButton.addEventListener('click', () => this.handleSearch());
        }

        // Bulk input events
        if (this.bulkInput) {
            this.bulkInput.addEventListener('input', (e) => this.handleBulkInput(e));
            this.bulkInput.addEventListener('paste', (e) => this.handleBulkPaste(e));
        }

        // Bulk search button
        if (this.bulkSearchButton) {
            this.bulkSearchButton.addEventListener('click', () => this.handleBulkSearch());
        }

        // Mode switching
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.switchMode(e.target.dataset.mode));
        });

        // TLD suggestions
        document.querySelectorAll('.tld-btn').forEach(btn => {
            btn.addEventListener('click', (e) => this.handleTLDClick(e.target.dataset.tld));
        });

        // Clear history
        const clearHistoryBtn = document.querySelector('.clear-history');
        if (clearHistoryBtn) {
            clearHistoryBtn.addEventListener('click', () => this.clearSearchHistory());
        }

        // Generator functionality
        const generateBtn = document.querySelector('#generateBtn');
        if (generateBtn) {
            generateBtn.addEventListener('click', () => this.generateDomainSuggestions());
        }

        // Global click handler for suggestions
        document.addEventListener('click', (e) => this.handleDocumentClick(e));
    }

    handleInput(event) {
        const value = event.target.value.trim().toLowerCase();
        this.currentInput = value;

        // Clear previous validation timeout
        if (this.validationTimeout) {
            clearTimeout(this.validationTimeout);
        }

        // Update search button state
        this.updateSearchButtonState();

        // Validate input after delay
        if (this.options.enableValidation && value) {
            this.validationTimeout = setTimeout(() => {
                this.validateDomain(value);
            }, 300);
        } else {
            this.clearValidation();
        }

        // Generate suggestions
        if (this.options.enableSuggestions && value.length > 1) {
            this.generateSuggestions(value);
        } else {
            this.hideSuggestions();
        }
    }

    handleKeyDown(event) {
        if (event.key === 'Enter') {
            event.preventDefault();
            this.handleSearch();
        } else if (event.key === 'Escape') {
            this.hideSuggestions();
            this.domainInput.blur();
        } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
            this.navigateSuggestions(event.key === 'ArrowDown' ? 1 : -1);
            event.preventDefault();
        }
    }

    handleFocus() {
        if (this.currentInput && this.suggestions.length > 0) {
            this.showSuggestions();
        }
        this.showSearchHistory();
    }

    handleBlur() {
        // Delay hiding suggestions to allow for clicks
        setTimeout(() => {
            this.hideSuggestions();
            this.hideSearchHistory();
        }, 150);
    }

    handleSearch() {
        const domain = this.currentInput.trim();
        
        if (!domain) {
            this.showValidationMessage('Please enter a domain name', 'error');
            return;
        }

        if (!this.isValidDomain(domain)) {
            this.showValidationMessage('Please enter a valid domain name', 'error');
            return;
        }

        this.performSearch([domain]);
        this.addToSearchHistory(domain);
        this.hideSuggestions();
    }

    handleBulkInput(event) {
        const value = event.target.value;
        const domains = this.parseBulkInput(value);
        this.updateBulkCounter(domains.length);
        this.updateBulkSearchButtonState(domains.length > 0);
    }

    handleBulkPaste(event) {
        // Allow paste and then process
        setTimeout(() => {
            const domains = this.parseBulkInput(event.target.value);
            this.updateBulkCounter(domains.length);
        }, 10);
    }

    handleBulkSearch() {
        const bulkValue = this.bulkInput?.value || '';
        const domains = this.parseBulkInput(bulkValue);
        
        if (domains.length === 0) {
            this.showNotification('Please enter at least one domain', 'error');
            return;
        }

        const validDomains = domains.filter(domain => this.isValidDomain(domain));
        const invalidDomains = domains.filter(domain => !this.isValidDomain(domain));

        if (invalidDomains.length > 0) {
            this.showNotification(`${invalidDomains.length} invalid domains will be skipped`, 'warning');
        }

        if (validDomains.length > 0) {
            this.performSearch(validDomains);
            validDomains.forEach(domain => this.addToSearchHistory(domain));
        }
    }

    handleTLDClick(tld) {
        const baseDomain = this.getBaseDomain(this.currentInput);
        if (baseDomain) {
            const newDomain = baseDomain + tld;
            this.domainInput.value = newDomain;
            this.currentInput = newDomain;
            this.handleSearch();
        }
    }

    handleDocumentClick(event) {
        if (!event.target.closest('.domain-input-wrapper')) {
            this.hideSuggestions();
            this.hideSearchHistory();
        }
    }

    switchMode(mode) {
        this.currentMode = mode;
        
        // Update active mode button
        document.querySelectorAll('.mode-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.mode === mode);
        });

        // Show/hide appropriate input modes
        document.querySelectorAll('.input-mode').forEach(modeEl => {
            modeEl.classList.toggle('active', modeEl.classList.contains(`${mode}-mode`));
        });
    }

    validateDomain(domain) {
        if (this.isValidating) return;
        
        this.isValidating = true;
        this.showValidationMessage('Checking domain format...', 'checking');

        // Simulate validation delay
        setTimeout(() => {
            if (this.isValidDomain(domain)) {
                this.showValidationMessage('✓ Valid domain format', 'success');
            } else {
                this.showValidationMessage('✗ Invalid domain format', 'error');
            }
            this.isValidating = false;
        }, 500);
    }

    isValidDomain(domain) {
        if (!domain || typeof domain !== 'string') return false;
        
        // Basic domain validation regex
        const domainRegex = /^[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(\.[a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*\.[a-zA-Z]{2,}$/;
        
        // Additional checks
        if (domain.length > 253) return false;
        if (domain.startsWith('-') || domain.endsWith('-')) return false;
        if (domain.includes('..')) return false;
        
        return domainRegex.test(domain);
    }

    getBaseDomain(domain) {
        if (!domain) return '';
        
        // Remove existing TLD if present
        const parts = domain.split('.');
        if (parts.length > 1) {
            return parts[0];
        }
        return domain;
    }

    parseBulkInput(input) {
        if (!input) return [];
        
        return input
            .split(/[\n,;]+/)
            .map(domain => domain.trim().toLowerCase())
            .filter(domain => domain.length > 0)
            .filter((domain, index, array) => array.indexOf(domain) === index); // Remove duplicates
    }

    generateSuggestions(input) {
        const baseDomain = this.getBaseDomain(input);
        if (!baseDomain || baseDomain.length < 2) {
            this.hideSuggestions();
            return;
        }

        this.suggestions = [];

        // Add TLD variations
        this.options.popularTLDs.forEach(tld => {
            if (!input.includes('.') || !input.endsWith(tld)) {
                this.suggestions.push(baseDomain + tld);
            }
        });

        // Add from search history
        const historyMatches = this.searchHistory
            .filter(domain => domain.includes(baseDomain) && domain !== input)
            .slice(0, 3);
        
        this.suggestions.push(...historyMatches);

        // Limit suggestions
        this.suggestions = this.suggestions.slice(0, this.options.maxSuggestions);

        if (this.suggestions.length > 0) {
            this.showSuggestions();
        } else {
            this.hideSuggestions();
        }
    }

    generateDomainSuggestions() {
        const keywordInput = document.querySelector('#keywordInput');
        const generatorType = document.querySelector('#generatorType');
        const suggestionsContainer = document.querySelector('#generatedSuggestions');
        
        if (!keywordInput || !generatorType || !suggestionsContainer) return;

        const keywords = keywordInput.value.trim().split(/\s+/).filter(k => k.length > 0);
        const type = generatorType.value;

        if (keywords.length === 0) {
            this.showNotification('Please enter at least one keyword', 'error');
            return;
        }

        const suggestions = this.createDomainSuggestions(keywords, type);
        this.displayGeneratedSuggestions(suggestions, suggestionsContainer);
    }

    createDomainSuggestions(keywords, type) {
        const suggestions = [];
        const prefixes = ['get', 'my', 'the', 'go', 'try', 'use'];
        const suffixes = ['app', 'hub', 'lab', 'pro', 'zone', 'spot', 'io', 'ly'];

        keywords.forEach(keyword => {
            // Base keyword with popular TLDs
            this.options.popularTLDs.forEach(tld => {
                suggestions.push(keyword + tld);
            });

            if (type === 'creative') {
                // Prefix + keyword combinations
                prefixes.forEach(prefix => {
                    suggestions.push(prefix + keyword + '.com');
                    suggestions.push(prefix + keyword + '.io');
                });
                
                // Keyword + suffix combinations
                suffixes.forEach(suffix => {
                    suggestions.push(keyword + suffix + '.com');
                });
            } else if (type === 'brandable') {
                // Creative brandable combinations
                const variations = [
                    keyword + 'ly',
                    keyword + 'fy',
                    keyword + 'io',
                    'i' + keyword,
                    keyword.slice(0, -1) + 'r'
                ];
                variations.forEach(variation => {
                    suggestions.push(variation + '.com');
                    suggestions.push(variation + '.io');
                });
            } else if (type === 'short') {
                // Short combinations
                if (keyword.length > 4) {
                    const short = keyword.substring(0, 4);
                    suggestions.push(short + '.com');
                    suggestions.push(short + '.io');
                    suggestions.push(short + '.co');
                }
            }
        });

        // Combine keywords
        if (keywords.length > 1) {
            for (let i = 0; i < keywords.length - 1; i++) {
                suggestions.push(keywords[i] + keywords[i + 1] + '.com');
                suggestions.push(keywords[i] + keywords[i + 1] + '.io');
            }
        }

        // Remove duplicates and limit
        return [...new Set(suggestions)].slice(0, 20);
    }

    displayGeneratedSuggestions(suggestions, container) {
        container.innerHTML = `
            <div class="suggestions-header">
                <span class="suggestions-title">Generated Suggestions (${suggestions.length})</span>
                <button class="check-all-btn">Check All</button>
            </div>
            <div class="suggestions-grid">
                ${suggestions.map(domain => `
                    <div class="suggestion-item">
                        <span class="suggestion-domain">${domain}</span>
                        <button class="check-btn" data-domain="${domain}">Check</button>
                    </div>
                `).join('')}
            </div>
        `;

        // Add event listeners
        container.querySelectorAll('.check-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const domain = e.target.dataset.domain;
                this.performSearch([domain]);
                this.addToSearchHistory(domain);
            });
        });

        container.querySelector('.check-all-btn')?.addEventListener('click', () => {
            this.performSearch(suggestions);
            suggestions.forEach(domain => this.addToSearchHistory(domain));
        });
    }

    showSuggestions() {
        if (!this.suggestionContainer || this.suggestions.length === 0) return;

        this.suggestionContainer.innerHTML = `
            <div class="suggestions-list">
                ${this.suggestions.map((suggestion, index) => `
                    <div class="suggestion-item${index === 0 ? ' selected' : ''}" data-domain="${suggestion}">
                        <span class="suggestion-text">${suggestion}</span>
                        <span class="suggestion-action">↩</span>
                    </div>
                `).join('')}
            </div>
        `;

        this.suggestionContainer.classList.add('visible');

        // Add click handlers
        this.suggestionContainer.querySelectorAll('.suggestion-item').forEach(item => {
            item.addEventListener('click', () => {
                const domain = item.dataset.domain;
                this.domainInput.value = domain;
                this.currentInput = domain;
                this.hideSuggestions();
                this.handleSearch();
            });
        });
    }

    hideSuggestions() {
        if (this.suggestionContainer) {
            this.suggestionContainer.classList.remove('visible');
        }
    }

    navigateSuggestions(direction) {
        const items = this.suggestionContainer?.querySelectorAll('.suggestion-item');
        if (!items || items.length === 0) return;

        const currentSelected = this.suggestionContainer.querySelector('.suggestion-item.selected');
        let currentIndex = currentSelected ? Array.from(items).indexOf(currentSelected) : -1;
        
        // Remove current selection
        if (currentSelected) {
            currentSelected.classList.remove('selected');
        }

        // Calculate new index
        currentIndex += direction;
        if (currentIndex < 0) currentIndex = items.length - 1;
        if (currentIndex >= items.length) currentIndex = 0;

        // Select new item
        items[currentIndex].classList.add('selected');
        
        // Update input value
        const selectedDomain = items[currentIndex].dataset.domain;
        this.domainInput.value = selectedDomain;
        this.currentInput = selectedDomain;
    }

    showSearchHistory() {
        const historySection = document.querySelector('#historySection');
        if (!historySection || this.searchHistory.length === 0) return;

        const historyList = historySection.querySelector('.history-list');
        if (historyList) {
            historyList.classList.add('visible');
        }
    }

    hideSearchHistory() {
        const historyList = document.querySelector('.history-list');
        if (historyList) {
            historyList.classList.remove('visible');
        }
    }

    showValidationMessage(message, type) {
        if (!this.validationStatus) return;

        this.validationStatus.innerHTML = `
            <span class="validation-icon ${type}"></span>
            <span class="validation-text">${message}</span>
        `;
        this.validationStatus.className = `validation-status ${type}`;
        this.validationStatus.classList.add('visible');

        if (this.options.onValidationChange) {
            this.options.onValidationChange(type === 'success', message);
        }
    }

    clearValidation() {
        if (this.validationStatus) {
            this.validationStatus.classList.remove('visible');
        }
    }

    updateSearchButtonState() {
        if (!this.searchButton) return;

        const hasInput = this.currentInput.length > 0;
        const isValid = hasInput && this.isValidDomain(this.currentInput);

        this.searchButton.disabled = !hasInput;
        this.searchButton.classList.toggle('valid', isValid);
        this.searchButton.classList.toggle('invalid', hasInput && !isValid);
    }

    updateBulkCounter(count) {
        const counter = document.querySelector('.domain-count');
        if (counter) {
            counter.textContent = `${count} domain${count !== 1 ? 's' : ''}`;
        }
    }

    updateBulkSearchButtonState(hasInput) {
        if (this.bulkSearchButton) {
            this.bulkSearchButton.disabled = !hasInput;
        }
    }

    performSearch(domains) {
        if (this.options.onSearch && typeof this.options.onSearch === 'function') {
            this.options.onSearch(domains);
        } else {
            console.log('Searching for domains:', domains);
        }
    }

    addToSearchHistory(domain) {
        if (!domain) return;

        // Remove if already exists
        this.searchHistory = this.searchHistory.filter(d => d !== domain);
        
        // Add to beginning
        this.searchHistory.unshift(domain);
        
        // Limit history size
        this.searchHistory = this.searchHistory.slice(0, 20);
        
        // Save to storage
        this.saveSearchHistory();
        this.updateHistoryDisplay();
    }

    getSearchHistory() {
        try {
            return JSON.parse(localStorage.getItem('jex-search-history') || '[]');
        } catch (e) {
            return [];
        }
    }

    saveSearchHistory() {
        try {
            localStorage.setItem('jex-search-history', JSON.stringify(this.searchHistory));
        } catch (e) {
            console.warn('Could not save search history');
        }
    }

    clearSearchHistory() {
        this.searchHistory = [];
        this.saveSearchHistory();
        this.updateHistoryDisplay();
        this.showNotification('Search history cleared', 'info');
    }

    loadSearchHistory() {
        this.updateHistoryDisplay();
    }

    updateHistoryDisplay() {
        const historyList = document.querySelector('.history-list');
        if (!historyList) return;

        if (this.searchHistory.length === 0) {
            historyList.innerHTML = '<div class="no-history">No recent searches</div>';
            return;
        }

        historyList.innerHTML = this.searchHistory.slice(0, 8).map(domain => `
            <div class="history-item" data-domain="${domain}">
                <span class="history-domain">${domain}</span>
                <button class="history-search-btn">Search</button>
            </div>
        `).join('');

        // Add click handlers
        historyList.querySelectorAll('.history-item').forEach(item => {
            item.addEventListener('click', () => {
                const domain = item.dataset.domain;
                this.domainInput.value = domain;
                this.currentInput = domain;
                this.handleSearch();
            });
        });
    }

    getFavorites() {
        try {
            return JSON.parse(localStorage.getItem('jex-favorites') || '[]');
        } catch (e) {
            return [];
        }
    }

    showNotification(message, type = 'info') {
        // Use global notification system if available
        if (window.jexApp && typeof window.jexApp.showNotification === 'function') {
            window.jexApp.showNotification(message, type);
        } else {
            console.log(`${type.toUpperCase()}: ${message}`);
        }
    }

    // Public methods for external use
    setValue(domain) {
        if (this.domainInput) {
            this.domainInput.value = domain;
            this.currentInput = domain;
            this.updateSearchButtonState();
        }
    }

    getValue() {
        return this.currentInput;
    }

    focus() {
        if (this.domainInput) {
            this.domainInput.focus();
        }
    }

    clear() {
        if (this.domainInput) {
            this.domainInput.value = '';
            this.currentInput = '';
            this.updateSearchButtonState();
            this.clearValidation();
            this.hideSuggestions();
        }
    }

    destroy() {
        // Clean up event listeners and references
        if (this.validationTimeout) {
            clearTimeout(this.validationTimeout);
        }
        
        // Remove any added event listeners
        document.removeEventListener('click', this.handleDocumentClick);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = DomainInput;
}

// Make available globally
if (typeof window !== 'undefined') {
    window.DomainInput = DomainInput;
}