// JEX Domain Checker - Results Display Component
class ResultsDisplay {
    constructor(containerElement) {
        this.container = containerElement;
        this.currentResults = [];
        this.sortBy = 'domain'; // domain, availability, price
        this.sortOrder = 'asc'; // asc, desc
        this.filterBy = 'all'; // all, available, taken
        this.init();
    }

    displayResults(results) {
        this.currentResults = results;
        this.render();
    }

    render() {
        if (!this.container) {
            console.error('Results container not found');
            return;
        }

        // Clear existing results
        this.container.innerHTML = '';

        if (this.currentResults.length === 0) {
            this.displayEmptyState();
            return;
        }

        // Apply filters and sorting
        const filteredResults = this.applyFilters(this.currentResults);
        const sortedResults = this.applySorting(filteredResults);

        // Create filter controls if multiple results
        if (this.currentResults.length > 1) {
            this.createFilterControls();
        }

        // Display results
        sortedResults.forEach(result => {
            const resultCard = this.createResultCard(result);
            this.container.appendChild(resultCard);
        });

        // Add summary if multiple results
        if (this.currentResults.length > 1) {
            this.addResultsSummary();
        }
    }

    createResultCard(result) {
        const card = document.createElement('div');
        card.className = `result-card ${this.getStatusClass(result)}`;
        
        // Add animation delay for staggered appearance
        const index = this.currentResults.indexOf(result);
        card.style.animationDelay = `${index * 100}ms`;
        card.style.animation = 'slideInUp 0.6s ease forwards';

        card.innerHTML = `
            <div class="domain-name">
                ${result.domain}
                <span class="status-badge ${this.getStatusClass(result)}">
                    ${this.getStatusIcon(result)} ${this.getStatusText(result)}
                </span>
            </div>
            
            <div class="domain-info">
                ${this.createDomainInfo(result)}
            </div>
            
            ${result.available ? this.createPricingSection(result) : this.createWhoisSection(result)}
            
            <div class="quick-actions">
                ${this.createQuickActions(result)}
            </div>
        `;

        // Add click handler for card interactions
        this.addCardInteractions(card, result);

        return card;
    }

    getStatusClass(result) {
        if (result.error) return 'error';
        if (result.available === undefined) return 'checking';
        return result.available ? 'available' : 'taken';
    }

    getStatusIcon(result) {
        if (result.error) return '❌';
        if (result.available === undefined) return '⏳';
        return result.available ? '✅' : '🚫';
    }

    getStatusText(result) {
        if (result.error) return 'Error';
        if (result.available === undefined) return 'Checking';
        return result.available ? 'Available' : 'Taken';
    }

    createDomainInfo(result) {
        const info = [];

        // Status info
        info.push(`
            <div class="info-row">
                <span class="info-label">Status:</span>
                <span class="info-value">${this.getStatusText(result)}</span>
            </div>
        `);

        // Price info for available domains
        if (result.available && result.price) {
            info.push(`
                <div class="info-row">
                    <span class="info-label">Price:</span>
                    <span class="info-value price">${result.price}</span>
                </div>
            `);
        }

        // TLD info
        const tld = result.domain.split('.').pop().toUpperCase();
        info.push(`
            <div class="info-row">
                <span class="info-label">TLD:</span>
                <span class="info-value">.${tld}</span>
            </div>
        `);

        // Check date
        if (result.checkedAt) {
            const checkDate = new Date(result.checkedAt).toLocaleString();
            info.push(`
                <div class="info-row">
                    <span class="info-label">Checked:</span>
                    <span class="info-value">${checkDate}</span>
                </div>
            `);
        }

        return info.join('');
    }

    createPricingSection(result) {
        if (!result.available) return '';

        return `
            <div class="pricing-section">
                <div class="info-row">
                    <span class="info-label">Registration:</span>
                    <span class="info-value price">${result.price || 'N/A'}</span>
                </div>
                ${result.registrars ? this.createRegistrarComparison(result.registrars) : ''}
            </div>
        `;
    }

    createRegistrarComparison(registrars) {
        if (!registrars || registrars.length === 0) return '';

        const registrarItems = registrars.map(reg => `
            <div class="registrar-item">
                <span class="registrar-name">${reg.name}</span>
                <span class="registrar-price">${reg.price}</span>
            </div>
        `).join('');

        return `
            <div class="registrar-comparison">
                <div class="info-label" style="margin-bottom: 8px;">Compare Prices:</div>
                ${registrarItems}
            </div>
        `;
    }

    createWhoisSection(result) {
        if (result.available || !result.whoisData) return '';

        const whois = result.whoisData;
        return `
            <div class="whois-section">
                <div class="whois-title">WHOIS Information</div>
                <div class="whois-info">
                    ${whois.registrar ? `<div><strong>Registrar:</strong> ${whois.registrar}</div>` : ''}
                    ${whois.registeredDate ? `<div><strong>Registered:</strong> ${whois.registeredDate}</div>` : ''}
                    ${whois.expiryDate ? `<div><strong>Expires:</strong> ${whois.expiryDate}</div>` : ''}
                    ${whois.nameServers ? `<div><strong>Name Servers:</strong> ${whois.nameServers.join(', ')}</div>` : ''}
                </div>
            </div>
        `;
    }

    createQuickActions(result) {
        const actions = [];

        if (result.available) {
            actions.push(`<button class="action-btn register-btn" data-domain="${result.domain}">🛒 Register</button>`);
            actions.push(`<button class="action-btn favorite-btn" data-domain="${result.domain}">❤️ Save</button>`);
        } else {
            actions.push(`<button class="action-btn whois-btn" data-domain="${result.domain}">🔍 Full WHOIS</button>`);
            actions.push(`<button class="action-btn monitor-btn" data-domain="${result.domain}">👁️ Monitor</button>`);
        }

        actions.push(`<button class="action-btn share-btn" data-domain="${result.domain}">📤 Share</button>`);

        return actions.join('');
    }

    addCardInteractions(card, result) {
        // Register button
        const registerBtn = card.querySelector('.register-btn');
        if (registerBtn) {
            registerBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.handleRegisterClick(result.domain);
            });
        }

        // Favorite button
        const favoriteBtn = card.querySelector('.favorite-btn');
        if (favoriteBtn) {
            favoriteBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.handleFavoriteClick(result.domain);
            });
        }

        // WHOIS button
        const whoisBtn = card.querySelector('.whois-btn');
        if (whoisBtn) {
            whoisBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.handleWhoisClick(result.domain);
            });
        }

        // Monitor button
        const monitorBtn = card.querySelector('.monitor-btn');
        if (monitorBtn) {
            monitorBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.handleMonitorClick(result.domain);
            });
        }

        // Share button
        const shareBtn = card.querySelector('.share-btn');
        if (shareBtn) {
            shareBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                this.handleShareClick(result.domain);
            });
        }

        // Card hover effects
        card.addEventListener('mouseenter', () => {
            card.style.transform = 'translateY(-5px) scale(1.02)';
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = 'translateY(0) scale(1)';
        });
    }

    handleRegisterClick(domain) {
        // Create mock registration URLs for different registrars
        const registrars = {
            'GoDaddy': `https://www.godaddy.com/domainsearch/find?domainToCheck=${domain}`,
            'Namecheap': `https://www.namecheap.com/domains/registration/results/?domain=${domain}`,
            'Google Domains': `https://domains.google.com/registrar/search?searchTerm=${domain}`
        };

        // Show registrar selection modal
        this.showRegistrarModal(domain, registrars);
    }

    handleFavoriteClick(domain) {
        // Check browser storage availability
        if (!this.isStorageAvailable()) {
            this.showNotification('Storage not available in this environment', 'warning');
            return;
        }

        // Add to favorites in localStorage
        let favorites = JSON.parse(localStorage.getItem('jex-favorites') || '[]');
        
        if (!favorites.includes(domain)) {
            favorites.push(domain);
            localStorage.setItem('jex-favorites', JSON.stringify(favorites));
            this.showNotification(`${domain} added to favorites! ❤️`, 'success');
        } else {
            this.showNotification(`${domain} is already in favorites`, 'info');
        }
    }

    handleWhoisClick(domain) {
        // Show detailed WHOIS modal
        this.showWhoisModal(domain);
    }

    handleMonitorClick(domain) {
        // Check browser storage availability
        if (!this.isStorageAvailable()) {
            this.showNotification('Monitoring not available in this environment', 'warning');
            return;
        }

        // Add to monitoring list
        let monitoring = JSON.parse(localStorage.getItem('jex-monitoring') || '[]');
        
        if (!monitoring.includes(domain)) {
            monitoring.push(domain);
            localStorage.setItem('jex-monitoring', JSON.stringify(monitoring));
            this.showNotification(`${domain} added to monitoring list! 👁️`, 'success');
        } else {
            this.showNotification(`${domain} is already being monitored`, 'info');
        }
    }

    handleShareClick(domain) {
        if (navigator.share) {
            navigator.share({
                title: `JEX Domain Check: ${domain}`,
                text: `Check out this domain availability: ${domain}`,
                url: window.location.href
            });
        } else {
            // Fallback to clipboard
            navigator.clipboard.writeText(`${domain} - Check availability at ${window.location.href}`);
            this.showNotification('Domain info copied to clipboard! 📋', 'success');
        }
    }

    showRegistrarModal(domain, registrars) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>Register ${domain}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <p>Choose a registrar to register this domain:</p>
                    <div class="registrar-list">
                        ${Object.entries(registrars).map(([name, url]) => `
                            <a href="${url}" target="_blank" class="registrar-link">
                                <span>${name}</span>
                                <span>→</span>
                            </a>
                        `).join('')}
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Close modal handlers
        modal.querySelector('.modal-close').onclick = () => modal.remove();
        modal.onclick = (e) => {
            if (e.target === modal) modal.remove();
        };

        setTimeout(() => modal.classList.add('show'), 10);
    }

    showWhoisModal(domain) {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="modal-header">
                    <h3>WHOIS Information: ${domain}</h3>
                    <button class="modal-close">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="whois-loading">
                        <div class="spinner"></div>
                        <p>Loading WHOIS data...</p>
                    </div>
                </div>
            </div>
        `;

        document.body.appendChild(modal);

        // Close modal handlers
        modal.querySelector('.modal-close').onclick = () => modal.remove();
        modal.onclick = (e) => {
            if (e.target === modal) modal.remove();
        };

        setTimeout(() => modal.classList.add('show'), 10);

        // Simulate WHOIS data loading
        setTimeout(() => {
            const modalBody = modal.querySelector('.modal-body');
            modalBody.innerHTML = `
                <div class="whois-data">
                    <div class="whois-section">
                        <h4>Domain Information</h4>
                        <div class="whois-row"><strong>Domain:</strong> ${domain}</div>
                        <div class="whois-row"><strong>Status:</strong> Registered</div>
                        <div class="whois-row"><strong>Registrar:</strong> Example Registrar Inc.</div>
                        <div class="whois-row"><strong>Created:</strong> 2020-01-15</div>
                        <div class="whois-row"><strong>Updated:</strong> 2023-01-15</div>
                        <div class="whois-row"><strong>Expires:</strong> 2025-01-15</div>
                    </div>
                    <div class="whois-section">
                        <h4>Name Servers</h4>
                        <div class="whois-row">ns1.example.com</div>
                        <div class="whois-row">ns2.example.com</div>
                    </div>
                    <div class="whois-note">
                        <p><em>Note: This is mock WHOIS data for demonstration purposes.</em></p>
                    </div>
                </div>
            `;
        }, 1500);
    }

    createFilterControls() {
        // Only create if doesn't exist
        if (this.container.querySelector('.filter-controls')) return;

        const filterControls = document.createElement('div');
        filterControls.className = 'filter-controls';
        filterControls.innerHTML = `
            <div class="filter-group">
                <label>Filter:</label>
                <select id="resultFilter">
                    <option value="all">All Results</option>
                    <option value="available">Available Only</option>
                    <option value="taken">Taken Only</option>
                </select>
            </div>
            <div class="filter-group">
                <label>Sort by:</label>
                <select id="resultSort">
                    <option value="domain">Domain Name</option>
                    <option value="availability">Availability</option>
                    <option value="price">Price</option>
                </select>
            </div>
        `;

        this.container.insertBefore(filterControls, this.container.firstChild);

        // Add event listeners
        document.getElementById('resultFilter').addEventListener('change', (e) => {
            this.filterBy = e.target.value;
            this.render();
        });

        document.getElementById('resultSort').addEventListener('change', (e) => {
            this.sortBy = e.target.value;
            this.render();
        });
    }

    applyFilters(results) {
        switch (this.filterBy) {
            case 'available':
                return results.filter(r => r.available === true);
            case 'taken':
                return results.filter(r => r.available === false);
            default:
                return results;
        }
    }

    applySorting(results) {
        return results.sort((a, b) => {
            let comparison = 0;
            
            switch (this.sortBy) {
                case 'domain':
                    comparison = a.domain.localeCompare(b.domain);
                    break;
                case 'availability':
                    comparison = (b.available ? 1 : 0) - (a.available ? 1 : 0);
                    break;
                case 'price':
                    const priceA = parseFloat((a.price || '0').replace(/[^0-9.]/g, ''));
                    const priceB = parseFloat((b.price || '0').replace(/[^0-9.]/g, ''));
                    comparison = priceA - priceB;
                    break;
            }
            
            return this.sortOrder === 'desc' ? -comparison : comparison;
        });
    }

    addResultsSummary() {
        const summary = document.createElement('div');
        summary.className = 'results-summary';
        
        const available = this.currentResults.filter(r => r.available).length;
        const taken = this.currentResults.filter(r => !r.available && !r.error).length;
        const errors = this.currentResults.filter(r => r.error).length;
        
        summary.innerHTML = `
            <div class="summary-stats">
                <div class="stat-item available">
                    <span class="stat-number">${available}</span>
                    <span class="stat-label">Available</span>
                </div>
                <div class="stat-item taken">
                    <span class="stat-number">${taken}</span>
                    <span class="stat-label">Taken</span>
                </div>
                ${errors > 0 ? `
                    <div class="stat-item error">
                        <span class="stat-number">${errors}</span>
                        <span class="stat-label">Errors</span>
                    </div>
                ` : ''}
            </div>
        `;
        
        this.container.appendChild(summary);
    }

    displayEmptyState() {
        this.container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🔍</div>
                <h3>No results to display</h3>
                <p>Enter a domain name above to start checking availability</p>
            </div>
        `;
    }

    clearResults() {
        this.currentResults = [];
        this.container.innerHTML = '';
    }

    showNotification(message, type = 'info') {
        // Use the global notification system if available
        if (window.jexApp && typeof window.jexApp.showNotification === 'function') {
            window.jexApp.showNotification(message, type);
            return;
        }

        // Fallback notification system
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.textContent = message;
        
        document.body.appendChild(notification);
        
        setTimeout(() => notification.classList.add('show'), 10);
        setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => notification.remove(), 300);
        }, 3000);
    }

    isStorageAvailable() {
        try {
            const test = '__storage_test__';
            localStorage.setItem(test, test);
            localStorage.removeItem(test);
            return true;
        } catch(e) {
            return false;
        }
    }

    // Animation styles
    addAnimationStyles() {
        if (document.getElementById('results-animations')) return;

        const styles = document.createElement('style');
        styles.id = 'results-animations';
        styles.textContent = `
            @keyframes slideInUp {
                from {
                    opacity: 0;
                    transform: translateY(30px);
                }
                to {
                    opacity: 1;
                    transform: translateY(0);
                }
            }

            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }

            .result-card {
                opacity: 0;
                transform: translateY(30px);
                background: rgba(255, 255, 255, 0.05);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 12px;
                padding: 20px;
                margin-bottom: 15px;
                transition: all 0.3s ease;
            }

            .result-card:hover {
                background: rgba(255, 255, 255, 0.08);
                border-color: rgba(102, 126, 234, 0.4);
            }

            .domain-name {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 15px;
                font-size: 1.2rem;
                font-weight: 600;
                color: white;
            }

            .status-badge {
                padding: 4px 8px;
                border-radius: 6px;
                font-size: 0.8rem;
                font-weight: 500;
            }

            .status-badge.available {
                background: rgba(0, 255, 136, 0.2);
                color: #00ff88;
                border: 1px solid rgba(0, 255, 136, 0.3);
            }

            .status-badge.taken {
                background: rgba(255, 71, 87, 0.2);
                color: #ff4757;
                border: 1px solid rgba(255, 71, 87, 0.3);
            }

            .status-badge.error {
                background: rgba(255, 165, 2, 0.2);
                color: #ffa502;
                border: 1px solid rgba(255, 165, 2, 0.3);
            }

            .domain-info {
                margin-bottom: 15px;
            }

            .info-row {
                display: flex;
                justify-content: space-between;
                margin-bottom: 8px;
                padding: 5px 0;
            }

            .info-label {
                color: rgba(255, 255, 255, 0.7);
                font-size: 0.9rem;
            }

            .info-value {
                color: white;
                font-weight: 500;
                font-size: 0.9rem;
            }

            .info-value.price {
                color: #667eea;
                font-weight: 600;
            }

            .quick-actions {
                display: flex;
                gap: 8px;
                flex-wrap: wrap;
                margin-top: 15px;
                padding-top: 15px;
                border-top: 1px solid rgba(255, 255, 255, 0.1);
            }

            .action-btn {
                padding: 8px 12px;
                border: 1px solid rgba(255, 255, 255, 0.2);
                background: rgba(255, 255, 255, 0.05);
                color: white;
                border-radius: 6px;
                cursor: pointer;
                font-size: 0.8rem;
                transition: all 0.3s ease;
            }

            .action-btn:hover {
                background: rgba(102, 126, 234, 0.2);
                border-color: rgba(102, 126, 234, 0.4);
                transform: translateY(-1px);
            }

            .modal-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.7);
                backdrop-filter: blur(5px);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 1000;
                opacity: 0;
                transition: opacity 0.3s ease;
            }

            .modal-overlay.show {
                opacity: 1;
            }

            .modal-content {
                background: rgba(255, 255, 255, 0.1);
                backdrop-filter: blur(20px);
                border: 1px solid rgba(255, 255, 255, 0.2);
                border-radius: 16px;
                padding: 30px;
                max-width: 500px;
                width: 90%;
                color: white;
                transform: scale(0.9);
                transition: transform 0.3s ease;
                max-height: 80vh;
                overflow-y: auto;
            }

            .modal-overlay.show .modal-content {
                transform: scale(1);
            }

            .modal-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 20px;
                padding-bottom: 15px;
                border-bottom: 1px solid rgba(255, 255, 255, 0.1);
            }

            .modal-close {
                background: none;
                border: none;
                color: white;
                font-size: 24px;
                cursor: pointer;
                padding: 5px;
                border-radius: 50%;
                transition: background 0.3s ease;
            }

            .modal-close:hover {
                background: rgba(255, 255, 255, 0.1);
            }

            .registrar-list {
                display: flex;
                flex-direction: column;
                gap: 10px;
                margin-top: 15px;
            }

            .registrar-link {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 15px;
                background: rgba(255, 255, 255, 0.05);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 8px;
                text-decoration: none;
                color: white;
                transition: all 0.3s ease;
            }

            .registrar-link:hover {
                background: rgba(102, 126, 234, 0.2);
                border-color: rgba(102, 126, 234, 0.4);
                transform: translateX(5px);
            }

            .whois-loading {
                text-align: center;
                padding: 40px 20px;
            }

            .spinner {
                width: 40px;
                height: 40px;
                border: 3px solid rgba(255, 255, 255, 0.1);
                border-top: 3px solid #667eea;
                border-radius: 50%;
                animation: spin 1s linear infinite;
                margin: 0 auto 20px;
            }

            .whois-data {
                max-height: 400px;
                overflow-y: auto;
            }

            .whois-section {
                margin-bottom: 20px;
                padding: 15px;
                background: rgba(255, 255, 255, 0.03);
                border-radius: 8px;
                border: 1px solid rgba(255, 255, 255, 0.1);
            }

            .whois-section h4 {
                margin-bottom: 10px;
                color: #667eea;
                font-size: 1rem;
            }

            .whois-row {
                padding: 5px 0;
                border-bottom: 1px solid rgba(255, 255, 255, 0.05);
                font-size: 0.9rem;
            }

            .whois-row:last-child {
                border-bottom: none;
            }

            .whois-note {
                margin-top: 15px;
                padding: 10px;
                background: rgba(255, 165, 2, 0.1);
                border-radius: 6px;
                border: 1px solid rgba(255, 165, 2, 0.2);
            }

            .whois-note em {
                color: rgba(255, 255, 255, 0.8);
                font-size: 0.85rem;
            }

            .filter-controls {
                display: flex;
                gap: 20px;
                margin-bottom: 25px;
                padding: 15px;
                background: rgba(255, 255, 255, 0.03);
                border-radius: 12px;
                border: 1px solid rgba(255, 255, 255, 0.1);
                flex-wrap: wrap;
            }

            .filter-group {
                display: flex;
                align-items: center;
                gap: 8px;
            }

            .filter-group label {
                color: rgba(255, 255, 255, 0.8);
                font-size: 0.9rem;
                font-weight: 500;
            }

            .filter-group select {
                background: rgba(255, 255, 255, 0.1);
                border: 1px solid rgba(255, 255, 255, 0.2);
                border-radius: 6px;
                color: white;
                padding: 6px 10px;
                font-size: 0.9rem;
                cursor: pointer;
            }

            .filter-group select:focus {
                outline: none;
                border-color: rgba(102, 126, 234, 0.6);
            }

            .results-summary {
                margin-top: 20px;
                padding: 20px;
                background: rgba(255, 255, 255, 0.03);
                border-radius: 12px;
                border: 1px solid rgba(255, 255, 255, 0.1);
            }

            .summary-stats {
                display: flex;
                justify-content: center;
                gap: 30px;
                flex-wrap: wrap;
            }

            .stat-item {
                text-align: center;
                padding: 15px;
                border-radius: 10px;
                min-width: 80px;
            }

            .stat-item.available {
                background: rgba(0, 255, 136, 0.1);
                border: 1px solid rgba(0, 255, 136, 0.2);
            }

            .stat-item.taken {
                background: rgba(255, 71, 87, 0.1);
                border: 1px solid rgba(255, 71, 87, 0.2);
            }

            .stat-item.error {
                background: rgba(255, 165, 2, 0.1);
                border: 1px solid rgba(255, 165, 2, 0.2);
            }

            .stat-number {
                display: block;
                font-size: 1.8rem;
                font-weight: 900;
                margin-bottom: 5px;
            }

            .stat-item.available .stat-number {
                color: #00ff88;
            }

            .stat-item.taken .stat-number {
                color: #ff4757;
            }

            .stat-item.error .stat-number {
                color: #ffa502;
            }

            .stat-label {
                font-size: 0.85rem;
                color: rgba(255, 255, 255, 0.8);
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }

            .empty-state {
                text-align: center;
                padding: 60px 20px;
                color: rgba(255, 255, 255, 0.6);
            }

            .empty-icon {
                font-size: 4rem;
                margin-bottom: 20px;
                opacity: 0.7;
            }

            .empty-state h3 {
                font-size: 1.5rem;
                margin-bottom: 10px;
                color: rgba(255, 255, 255, 0.8);
            }

            .empty-state p {
                font-size: 1rem;
                color: rgba(255, 255, 255, 0.6);
            }

            .pricing-section {
                margin-top: 15px;
                padding-top: 15px;
                border-top: 1px solid rgba(255, 255, 255, 0.1);
            }

            .registrar-comparison {
                margin-top: 10px;
            }

            .registrar-item {
                display: flex;
                justify-content: space-between;
                padding: 8px 0;
                font-size: 0.85rem;
            }

            .registrar-name {
                color: rgba(255, 255, 255, 0.8);
            }

            .registrar-price {
                color: #667eea;
                font-weight: 600;
            }

            .whois-section {
                margin-top: 15px;
                padding-top: 15px;
                border-top: 1px solid rgba(255, 255, 255, 0.1);
            }

            .whois-title {
                font-size: 1rem;
                font-weight: 600;
                color: #667eea;
                margin-bottom: 10px;
            }

            .whois-info {
                font-size: 0.85rem;
                line-height: 1.5;
            }

            .whois-info div {
                margin-bottom: 5px;
                color: rgba(255, 255, 255, 0.8);
            }

            .whois-info strong {
                color: white;
            }

            .notification {
                position: fixed;
                top: 20px;
                right: 20px;
                padding: 12px 20px;
                border-radius: 8px;
                color: white;
                font-weight: 500;
                z-index: 10000;
                transform: translateX(100%);
                transition: transform 0.3s ease;
                max-width: 300px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
            }

            .notification.show {
                transform: translateX(0);
            }

            .notification-success {
                background: rgba(0, 255, 136, 0.9);
                border: 1px solid rgba(0, 255, 136, 0.3);
            }

            .notification-info {
                background: rgba(102, 126, 234, 0.9);
                border: 1px solid rgba(102, 126, 234, 0.3);
            }

            .notification-warning {
                background: rgba(255, 165, 2, 0.9);
                border: 1px solid rgba(255, 165, 2, 0.3);
            }

            .notification-error {
                background: rgba(255, 71, 87, 0.9);
                border: 1px solid rgba(255, 71, 87, 0.3);
            }

            @media (max-width: 768px) {
                .filter-controls {
                    flex-direction: column;
                    gap: 15px;
                }

                .summary-stats {
                    gap: 20px;
                }

                .stat-item {
                    padding: 10px;
                    min-width: 60px;
                }

                .stat-number {
                    font-size: 1.4rem;
                }

                .modal-content {
                    padding: 20px;
                    margin: 20px;
                }

                .registrar-link {
                    padding: 12px;
                }

                .domain-name {
                    flex-direction: column;
                    align-items: flex-start;
                    gap: 10px;
                }

                .quick-actions {
                    flex-direction: column;
                }

                .action-btn {
                    width: 100%;
                    text-align: center;
                }

                .notification {
                    right: 10px;
                    left: 10px;
                    max-width: none;
                }
            }
        `;
        document.head.appendChild(styles);
    }

    // Initialize animations when component is created
    init() {
        this.addAnimationStyles();
    }

    // Utility method to get favorites
    getFavorites() {
        if (!this.isStorageAvailable()) return [];
        return JSON.parse(localStorage.getItem('jex-favorites') || '[]');
    }

    // Utility method to get monitoring list
    getMonitoring() {
        if (!this.isStorageAvailable()) return [];
        return JSON.parse(localStorage.getItem('jex-monitoring') || '[]');
    }

    // Method to update a specific result
    updateResult(domain, newData) {
        const index = this.currentResults.findIndex(r => r.domain === domain);
        if (index !== -1) {
            this.currentResults[index] = { ...this.currentResults[index], ...newData };
            this.render();
        }
    }

    // Method to remove a result
    removeResult(domain) {
        this.currentResults = this.currentResults.filter(r => r.domain !== domain);
        this.render();
    }

    // Method to add a new result
    addResult(result) {
        const existingIndex = this.currentResults.findIndex(r => r.domain === result.domain);
        if (existingIndex !== -1) {
            this.currentResults[existingIndex] = result;
        } else {
            this.currentResults.push(result);
        }
        this.render();
    }

    // Method to export results
    exportResults(format = 'json') {
        const data = this.currentResults;
        
        switch (format.toLowerCase()) {
            case 'csv':
                return this.exportToCSV(data);
            case 'json':
            default:
                return JSON.stringify(data, null, 2);
        }
    }

    exportToCSV(data) {
        const headers = ['Domain', 'Available', 'Price', 'TLD', 'Checked At', 'Error'];
        const rows = data.map(result => [
            result.domain,
            result.available ? 'Yes' : 'No',
            result.price || 'N/A',
            result.domain.split('.').pop().toUpperCase(),
            result.checkedAt ? new Date(result.checkedAt).toISOString() : '',
            result.error || ''
        ]);

        const csvContent = [headers, ...rows]
            .map(row => row.map(field => `"${field}"`).join(','))
            .join('\n');

        return csvContent;
    }

    // Method to get statistics
    getStatistics() {
        const total = this.currentResults.length;
        const available = this.currentResults.filter(r => r.available).length;
        const taken = this.currentResults.filter(r => !r.available && !r.error).length;
        const errors = this.currentResults.filter(r => r.error).length;

        return {
            total,
            available,
            taken,
            errors,
            availablePercentage: total > 0 ? Math.round((available / total) * 100) : 0,
            takenPercentage: total > 0 ? Math.round((taken / total) * 100) : 0
        };
    }
}

// Initialize animations when script loads
document.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes slideInUp {
            from {
                opacity: 0;
                transform: translateY(30px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }
    `;
    document.head.appendChild(style);
});

// Export for use in other modules (if using modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ResultsDisplay;
}

// Make available globally for browser usage
if (typeof window !== 'undefined') {
    window.ResultsDisplay = ResultsDisplay;
}