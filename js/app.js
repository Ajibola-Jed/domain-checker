// JEX Domain Checker - Main Application
class JEXDomainChecker {
    constructor() {
        this.selectedTlds = ['com'];
        this.isBulkMode = false;
        this.debounceTimer = null;
        this.cache = new Map();
        this.searchHistory = JSON.parse(localStorage.getItem('jex-search-history') || '[]');
        this.currentResults = [];
        
        // Initialize components
        this.api = new DomainAPI();
        this.resultsDisplay = new ResultsDisplay(document.getElementById('resultsGrid'));
        this.tldSelector = new TLDSelector(document.getElementById('tldSelector'));
        this.bulkChecker = new BulkChecker(document.getElementById('bulkInput'));
        this.whoisInfo = new WHOISInfo();
        this.pricingTable = new PricingTable();
        
        this.init();
    }

    init() {
        console.log('🚀 JEX Domain Checker initialized');
        this.bindEvents();
        this.setupTldSelector();
        this.displayWelcomeMessage();
        this.loadSearchHistory();
    }

    bindEvents() {
        const domainInput = document.getElementById('domainInput');
        const bulkInput = document.getElementById('bulkInput');
        const bulkToggle = document.getElementById('bulkToggle');
        const searchStatus = document.getElementById('searchStatus');

        // Real-time domain input
        domainInput.addEventListener('input', (e) => {
            this.handleDomainInput(e.target.value);
        });

        // Bulk input handler
        bulkInput.addEventListener('input', (e) => {
            this.handleBulkInput(e.target.value);
        });

        // Toggle bulk mode
        bulkToggle.addEventListener('click', () => {
            this.toggleBulkMode();
        });

        // Clear results on focus
        domainInput.addEventListener('focus', () => {
            if (domainInput.value === '') {
                this.clearResults();
            }
        });

        // Handle Enter key
        domainInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                e.preventDefault();
                this.handleDomainInput(e.target.value, true);
            }
        });
    }

    setupTldSelector() {
        const tldSelector = document.getElementById('tldSelector');
        tldSelector.addEventListener('click', (e) => {
            if (e.target.classList.contains('tld-btn')) {
                e.target.classList.toggle('selected');
                this.updateSelectedTlds();
                this.recheckCurrentDomain();
            }
        });
    }

    updateSelectedTlds() {
        const selectedBtns = document.querySelectorAll('.tld-btn.selected');
        this.selectedTlds = Array.from(selectedBtns).map(btn => btn.dataset.tld);
        
        // Ensure at least one TLD is selected
        if (this.selectedTlds.length === 0) {
            document.querySelector('.tld-btn[data-tld="com"]').classList.add('selected');
            this.selectedTlds = ['com'];
        }
    }

    handleDomainInput(value, forceCheck = false) {
        const searchStatus = document.getElementById('searchStatus');
        
        // Clear previous timer
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }

        // Clear status
        searchStatus.innerHTML = '';

        if (!value.trim()) {
            this.clearResults();
            return;
        }

        // Show typing indicator
        if (!forceCheck) {
            searchStatus.innerHTML = '⌨️';
        }

        // Debounce the search
        this.debounceTimer = setTimeout(() => {
            this.searchDomains(value);
        }, forceCheck ? 0 : 500);
    }

    handleBulkInput(value) {
        if (this.debounceTimer) {
            clearTimeout(this.debounceTimer);
        }

        if (!value.trim()) {
            this.clearResults();
            return;
        }

        this.debounceTimer = setTimeout(() => {
            const domains = value.split('\n')
                .map(line => line.trim())
                .filter(line => line && this.isValidDomain(line));
            
            if (domains.length > 0) {
                this.searchBulkDomains(domains);
            }
        }, 800);
    }

    async searchDomains(baseDomain) {
        const searchStatus = document.getElementById('searchStatus');
        
        // Validate domain format
        const cleanDomain = this.cleanDomainInput(baseDomain);
        if (!cleanDomain) {
            searchStatus.innerHTML = '❌';
            this.showNotification('Please enter a valid domain name', 'error');
            return;
        }

        // Show loading
        searchStatus.innerHTML = '<div class="loading-spinner"></div>';
        
        // Generate domains to check
        const domainsToCheck = this.selectedTlds.map(tld => `${cleanDomain}.${tld}`);
        
        // Clear previous results
        this.clearResults();
        
        // Show loading cards
        this.showLoadingCards(domainsToCheck);

        try {
            // Check all domains
            const results = await Promise.all(
                domainsToCheck.map(domain => this.checkSingleDomain(domain))
            );

            // Update results
            this.currentResults = results;
            this.resultsDisplay.displayResults(results);
            
            // Add to search history
            this.addToSearchHistory(cleanDomain);
            
            // Show suggestions for unavailable domains
            this.showSuggestions(cleanDomain, results);
            
            searchStatus.innerHTML = '✅';
            
        } catch (error) {
            console.error('Search error:', error);
            searchStatus.innerHTML = '❌';
            this.showNotification('Search failed. Please try again.', 'error');
        }
    }

    async searchBulkDomains(domains) {
        this.clearResults();
        this.showLoadingCards(domains);

        try {
            const results = await Promise.all(
                domains.map(domain => this.checkSingleDomain(domain))
            );

            this.currentResults = results;
            this.resultsDisplay.displayResults(results);
            
            // Add all to search history
            domains.forEach(domain => {
                const baseDomain = domain.split('.')[0];
                this.addToSearchHistory(baseDomain);
            });

        } catch (error) {
            console.error('Bulk search error:', error);
            this.showNotification('Bulk search failed. Please try again.', 'error');
        }
    }

    async checkSingleDomain(domain) {
        // Check cache first
        if (this.cache.has(domain)) {
            return this.cache.get(domain);
        }

        try {
            // Simulate API call with realistic delay
            await new Promise(resolve => setTimeout(resolve, Math.random() * 1000 + 500));
            
            const result = await this.api.checkDomain(domain);
            
            // Add pricing info
            const tld = domain.split('.').pop();
            result.price = this.pricingTable.getPrice(tld);
            result.registrars = this.pricingTable.getRegistrarPricing(tld);
            
            // Add WHOIS info for taken domains
            if (!result.available) {
                result.whoisData = await this.whoisInfo.getWHOISInfo(domain);
            }

            // Cache result
            this.cache.set(domain, result);
            
            return result;
            
        } catch (error) {
            console.error(`Error checking ${domain}:`, error);
            return {
                domain: domain,
                available: false,
                error: true,
                message: 'Check failed'
            };
        }
    }

    showLoadingCards(domains) {
        const resultsGrid = document.getElementById('resultsGrid');
        resultsGrid.innerHTML = '';

        domains.forEach(domain => {
            const loadingCard = document.createElement('div');
            loadingCard.className = 'result-card checking';
            loadingCard.innerHTML = `
                <div class="domain-name">
                    ${domain}
                    <span class="status-badge checking">Checking</span>
                </div>
                <div class="domain-info">
                    <div class="info-row">
                        <span class="info-label">Status:</span>
                        <div class="loading-spinner"></div>
                    </div>
                </div>
            `;
            resultsGrid.appendChild(loadingCard);
        });
    }

    showSuggestions(baseDomain, results) {
        const unavailableDomains = results.filter(r => !r.available);
        
        if (unavailableDomains.length === 0) return;

        const suggestionsContainer = document.getElementById('suggestions');
        const suggestionsList = document.getElementById('suggestionList');
        
        // Generate alternative suggestions
        const suggestions = this.generateSuggestions(baseDomain);
        
        if (suggestions.length > 0) {
            suggestionsList.innerHTML = '';
            suggestions.forEach(suggestion => {
                const suggestionItem = document.createElement('div');
                suggestionItem.className = 'suggestion-item';
                suggestionItem.textContent = suggestion;
                suggestionItem.addEventListener('click', () => {
                    document.getElementById('domainInput').value = suggestion;
                    this.handleDomainInput(suggestion, true);
                });
                suggestionsList.appendChild(suggestionItem);
            });
            
            suggestionsContainer.style.display = 'block';
        }
    }

    generateSuggestions(baseDomain) {
        const prefixes = ['get', 'my', 'the', 'try', 'go', 'new'];
        const suffixes = ['app', 'hub', 'lab', 'pro', 'web', 'online', 'now', 'plus'];
        const alternatives = [];

        // Add prefixes
        prefixes.forEach(prefix => {
            alternatives.push(`${prefix}${baseDomain}`);
        });

        // Add suffixes
        suffixes.forEach(suffix => {
            alternatives.push(`${baseDomain}${suffix}`);
        });

        // Add with numbers
        for (let i = 1; i <= 5; i++) {
            alternatives.push(`${baseDomain}${i}`);
        }

        // Add with hyphens
        alternatives.push(`${baseDomain}-app`);
        alternatives.push(`${baseDomain}-online`);

        return alternatives.slice(0, 8); // Limit to 8 suggestions
    }

    toggleBulkMode() {
        const bulkInput = document.getElementById('bulkInput');
        const bulkToggle = document.getElementById('bulkToggle');
        const domainInput = document.getElementById('domainInput');

        this.isBulkMode = !this.isBulkMode;

        if (this.isBulkMode) {
            bulkInput.classList.add('active');
            bulkToggle.textContent = 'Switch to Single Check';
            domainInput.style.display = 'none';
            bulkInput.focus();
        } else {
            bulkInput.classList.remove('active');
            bulkToggle.textContent = 'Switch to Bulk Check';
            domainInput.style.display = 'block';
            domainInput.focus();
        }

        this.clearResults();
    }

    cleanDomainInput(input) {
        // Remove protocol and www
        let clean = input.toLowerCase()
            .replace(/^https?:\/\//, '')
            .replace(/^www\./, '');

        // Extract base domain (remove TLD if present)
        if (clean.includes('.')) {
            clean = clean.split('.')[0];
        }

        // Validate format
        if (!/^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]?$/.test(clean)) {
            return null;
        }

        return clean;
    }

    isValidDomain(domain) {
        const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.[a-zA-Z]{2,}$/;
        return domainRegex.test(domain);
    }

    recheckCurrentDomain() {
        const domainInput = document.getElementById('domainInput');
        const bulkInput = document.getElementById('bulkInput');

        if (this.isBulkMode && bulkInput.value.trim()) {
            this.handleBulkInput(bulkInput.value);
        } else if (!this.isBulkMode && domainInput.value.trim()) {
            this.handleDomainInput(domainInput.value, true);
        }
    }

    clearResults() {
        this.resultsDisplay.clearResults();
        document.getElementById('suggestions').style.display = 'none';
    }

    addToSearchHistory(domain) {
        // Remove if already exists
        this.searchHistory = this.searchHistory.filter(item => item !== domain);
        
        // Add to beginning
        this.searchHistory.unshift(domain);
        
        // Limit to 10 items
        this.searchHistory = this.searchHistory.slice(0, 10);
        
        // Save to localStorage
        localStorage.setItem('jex-search-history', JSON.stringify(this.searchHistory));
        
        this.displaySearchHistory();
    }

    loadSearchHistory() {
        if (this.searchHistory.length > 0) {
            this.displaySearchHistory();
        }
    }

    displaySearchHistory() {
        // Create or update search history section
        let historySection = document.querySelector('.search-history');
        if (!historySection && this.searchHistory.length > 0) {
            historySection = document.createElement('div');
            historySection.className = 'search-history';
            historySection.innerHTML = `
                <div class="history-title">🕒 Recent Searches</div>
                <div class="history-list" id="historyList"></div>
            `;
            document.querySelector('.search-section').appendChild(historySection);
        }

        if (historySection) {
            const historyList = historySection.querySelector('#historyList');
            historyList.innerHTML = '';

            this.searchHistory.forEach(domain => {
                const historyItem = document.createElement('div');
                historyItem.className = 'history-item';
                historyItem.textContent = domain;
                historyItem.addEventListener('click', () => {
                    document.getElementById('domainInput').value = domain;
                    this.handleDomainInput(domain, true);
                });
                historyList.appendChild(historyItem);
            });
        }
    }

    showNotification(message, type = 'info') {
        // Remove existing notifications
        const existingNotifications = document.querySelectorAll('.notification');
        existingNotifications.forEach(n => n.remove());

        // Create new notification
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        // Show notification
        setTimeout(() => notification.classList.add('show'), 100);
        
        // Hide notification after 3 seconds
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    displayWelcomeMessage() {
        const resultsGrid = document.getElementById('resultsGrid');
        resultsGrid.innerHTML = `
            <div class="welcome-card" style="grid-column: 1 / -1; text-align: center; padding: 40px; background: rgba(255,255,255,0.03); border-radius: 16px; border: 1px solid rgba(255,255,255,0.1);">
                <h2 style="color: #667eea; margin-bottom: 15px; font-size: 1.8rem;">Welcome to JEX Domain Checker</h2>
                <p style="color: rgba(255,255,255,0.8); font-size: 1.1rem; margin-bottom: 20px;">Enter a domain name above to check availability across multiple TLDs</p>
                <div style="display: flex; justify-content: center; gap: 20px; flex-wrap: wrap;">
                    <div style="background: rgba(0,255,136,0.1); padding: 15px 20px; border-radius: 10px; border: 1px solid rgba(0,255,136,0.2);">
                        <strong style="color: #00ff88;">✓ Real-time checking</strong>
                    </div>
                    <div style="background: rgba(102,126,234,0.1); padding: 15px 20px; border-radius: 10px; border: 1px solid rgba(102,126,234,0.2);">
                        <strong style="color: #667eea;">⚡ Multiple TLDs</strong>
                    </div>
                    <div style="background: rgba(255,165,2,0.1); padding: 15px 20px; border-radius: 10px; border: 1px solid rgba(255,165,2,0.2);">
                        <strong style="color: #ffa502;">💰 Price comparison</strong>
                    </div>
                </div>
            </div>
        `;
    }

    // Export functionality
    exportResults(format = 'json') {
        if (this.currentResults.length === 0) {
            this.showNotification('No results to export', 'warning');
            return;
        }

        const data = this.currentResults.map(result => ({
            domain: result.domain,
            available: result.available,
            price: result.price,
            registrar: result.registrar || 'N/A'
        }));

        let content, filename, mimeType;

        switch (format) {
            case 'csv':
                content = this.convertToCSV(data);
                filename = 'jex-domain-results.csv';
                mimeType = 'text/csv';
                break;
            case 'json':
                content = JSON.stringify(data, null, 2);
                filename = 'jex-domain-results.json';
                mimeType = 'application/json';
                break;
            default:
                return;
        }

        this.downloadFile(content, filename, mimeType);
        this.showNotification(`Results exported as ${format.toUpperCase()}`, 'success');
    }

    convertToCSV(data) {
        const headers = ['Domain', 'Available', 'Price', 'Registrar'];
        const rows = data.map(item => [
            item.domain,
            item.available ? 'Yes' : 'No',
            item.price || 'N/A',
            item.registrar || 'N/A'
        ]);

        return [headers, ...rows].map(row => row.join(',')).join('\n');
    }

    downloadFile(content, filename, mimeType) {
        const blob = new Blob([content], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    }
}

// Debug: Check if components are loaded
console.log('DomainInput:', typeof DomainInput);
console.log('BulkChecker:', typeof BulkChecker);
console.log('ResultsDisplay:', typeof ResultsDisplay);

// Initialize components with debug logging
const domainInput = new DomainInput({
    onSearch: (domains) => {
        console.log('🔍 Search triggered for:', domains);
        
        // This is where the connection should happen
        if (window.bulkChecker) {
            window.bulkChecker.checkDomains(domains)
                .then(results => {
                    console.log('✅ Results received:', results);
                    if (window.resultsDisplay) {
                        window.resultsDisplay.displayResults(results);
                    }
                })
                .catch(error => {
                    console.error('❌ Search error:', error);
                });
        } else {
            console.error('❌ BulkChecker not found');
        }
    }
});

// Initialize the application when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    window.jexApp = new JEXDomainChecker();
    
    // Add keyboard shortcuts
    document.addEventListener('keydown', (e) => {
        // Ctrl/Cmd + K to focus search
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            document.getElementById('domainInput').focus();
        }
        
        // Escape to clear results
        if (e.key === 'Escape') {
            window.jexApp.clearResults();
            document.getElementById('domainInput').blur();
        }
    });
    
    console.log('🎉 JEX Domain Checker ready!');
});

