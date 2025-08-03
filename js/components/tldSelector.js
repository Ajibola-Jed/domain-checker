// JEX Domain Checker - TLD Selector Component
class TLDSelector {
    constructor(selectorElement) {
        this.selector = selectorElement;
        this.selectedTlds = ['com'];
        this.availableTlds = [
            { tld: '.com', name: 'Commercial', popular: true },
            { tld: '.net', name: 'Network', popular: true },
            { tld: '.org', name: 'Organization', popular: true },
            { tld: '.io', name: 'Input/Output', popular: true },
            { tld: '.co', name: 'Company', popular: true },
            { tld: '.ai', name: 'Artificial Intelligence', popular: true },
            { tld: '.dev', name: 'Developer', popular: true },
            { tld: '.app', name: 'Application', popular: true },
            { tld: '.tech', name: 'Technology', popular: false },
            { tld: '.online', name: 'Online', popular: false },
            { tld: '.site', name: 'Website', popular: false },
            { tld: '.store', name: 'Store', popular: false },
            { tld: '.blog', name: 'Blog', popular: false },
            { tld: '.info', name: 'Information', popular: false },
            { tld: '.biz', name: 'Business', popular: false },
            { tld: '.me', name: 'Personal', popular: false }
        ];
        
        this.init();
    }

    init() {
        if (!this.selector) {
            console.error('TLD Selector element not found');
            return;
        }

        this.bindEvents();
        this.createExpandButton();
        console.log('🎯 TLD Selector initialized');
    }

    bindEvents() {
        this.selector.addEventListener('click', this.handleTldClick.bind(this));
        
        // Add keyboard navigation
        this.selector.addEventListener('keydown', this.handleKeydown.bind(this));
        
        // Make TLD buttons focusable
        this.makeTldButtonsFocusable();
    }

    handleTldClick(e) {
        if (e.target.classList.contains('tld-btn')) {
            this.toggleTld(e.target);
        } else if (e.target.classList.contains('expand-tlds-btn')) {
            this.toggleExpandedView();
        }
    }

    handleKeydown(e) {
        if (e.target.classList.contains('tld-btn')) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.toggleTld(e.target);
            } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                this.focusNextTld(e.key === 'ArrowRight');
            }
        }
    }

    toggleTld(button) {
        const tld = button.dataset.tld;
        const wasSelected = button.classList.contains('selected');
        
        if (wasSelected) {
            // Prevent deselecting all TLDs
            const selectedCount = this.selector.querySelectorAll('.tld-btn.selected').length;
            if (selectedCount === 1) {
                this.showNotification('At least one TLD must be selected', 'warning');
                return;
            }
            
            button.classList.remove('selected');
            this.selectedTlds = this.selectedTlds.filter(t => t !== tld);
        } else {
            button.classList.add('selected');
            this.selectedTlds.push(tld);
        }
        
        // Add visual feedback
        this.addSelectionFeedback(button, !wasSelected);
        
        // Trigger change event
        this.triggerChangeEvent();
        
        console.log('Selected TLDs:', this.selectedTlds);
    }

    addSelectionFeedback(button, selected) {
        // Add a temporary pulse effect
        const pulseClass = selected ? 'pulse-selected' : 'pulse-deselected';
        button.classList.add(pulseClass);
        
        setTimeout(() => {
            button.classList.remove(pulseClass);
        }, 300);

        // Add styles for pulse effects if not already added
        this.addPulseStyles();
    }

    addPulseStyles() {
        if (document.getElementById('tld-pulse-styles')) return;

        const styles = document.createElement('style');
        styles.id = 'tld-pulse-styles';
        styles.textContent = `
            .pulse-selected {
                animation: pulseSelected 0.3s ease;
            }
            
            .pulse-deselected {
                animation: pulseDeselected 0.3s ease;
            }
            
            @keyframes pulseSelected {
                0% { transform: scale(1); }
                50% { transform: scale(1.1); box-shadow: 0 0 20px rgba(102, 126, 234, 0.6); }
                100% { transform: scale(1); }
            }
            
            @keyframes pulseDeselected {
                0% { transform: scale(1); }
                50% { transform: scale(0.95); opacity: 0.7; }
                100% { transform: scale(1); opacity: 1; }
            }
        `;
        document.head.appendChild(styles);
    }

    focusNextTld(forward) {
        const buttons = Array.from(this.selector.querySelectorAll('.tld-btn'));
        const currentIndex = buttons.indexOf(document.activeElement);
        
        if (currentIndex === -1) return;
        
        const nextIndex = forward 
            ? (currentIndex + 1) % buttons.length
            : (currentIndex - 1 + buttons.length) % buttons.length;
            
        buttons[nextIndex].focus();
    }

    makeTldButtonsFocusable() {
        const buttons = this.selector.querySelectorAll('.tld-btn');
        buttons.forEach(button => {
            button.setAttribute('tabindex', '0');
            button.setAttribute('role', 'checkbox');
            button.setAttribute('aria-checked', button.classList.contains('selected'));
        });
    }

    createExpandButton() {
        // Check if expand button already exists
        if (this.selector.querySelector('.expand-tlds-btn')) return;

        const expandButton = document.createElement('div');
        expandButton.className = 'tld-btn expand-tlds-btn';
        expandButton.innerHTML = '<span>+</span> More TLDs';
        expandButton.setAttribute('tabindex', '0');
        expandButton.setAttribute('role', 'button');
        expandButton.setAttribute('aria-label', 'Show more TLD options');
        
        this.selector.appendChild(expandButton);
    }

    toggleExpandedView() {
        const existingExpanded = this.selector.querySelector('.expanded-tlds');
        
        if (existingExpanded) {
            this.hideExpandedTlds();
        } else {
            this.showExpandedTlds();
        }
    }

    showExpandedTlds() {
        const expandButton = this.selector.querySelector('.expand-tlds-btn');
        const currentTlds = Array.from(this.selector.querySelectorAll('.tld-btn:not(.expand-tlds-btn)'))
            .map(btn => btn.dataset.tld);
        
        // Get additional TLDs not currently shown
        const additionalTlds = this.availableTlds.filter(
            tldObj => !currentTlds.includes(tldObj.tld)
        );

        if (additionalTlds.length === 0) {
            this.showNotification('All available TLDs are already shown', 'info');
            return;
        }

        const expandedContainer = document.createElement('div');
        expandedContainer.className = 'expanded-tlds';
        
        const expandedGrid = document.createElement('div');
        expandedGrid.className = 'expanded-tlds-grid';
        
        additionalTlds.forEach(tldObj => {
            const button = this.createTldButton(tldObj);
            expandedGrid.appendChild(button);
        });

        const closeButton = document.createElement('button');
        closeButton.className = 'close-expanded-btn';
        closeButton.innerHTML = '✕ Close';
        closeButton.onclick = () => this.hideExpandedTlds();

        expandedContainer.appendChild(expandedGrid);
        expandedContainer.appendChild(closeButton);
        
        this.selector.appendChild(expandedContainer);
        
        // Update expand button
        expandButton.innerHTML = '<span>−</span> Less TLDs';
        
        // Animate in
        setTimeout(() => expandedContainer.classList.add('show'), 10);
        
        this.addExpandedStyles();
    }

    createTldButton(tldObj) {
        const button = document.createElement('div');
        button.className = 'tld-btn expanded-tld-btn';
        button.dataset.tld = tldObj.tld;
        button.setAttribute('tabindex', '0');
        button.setAttribute('role', 'checkbox');
        button.setAttribute('aria-checked', 'false');
        
        const isSelected = this.selectedTlds.includes(tldObj.tld);
        if (isSelected) {
            button.classList.add('selected');
            button.setAttribute('aria-checked', 'true');
        }
        
        button.innerHTML = `
            <span class="tld-extension">.${tldObj.tld}</span>
            <span class="tld-description">${tldObj.name}</span>
        `;
        
        return button;
    }

    hideExpandedTlds() {
        const expandedContainer = this.selector.querySelector('.expanded-tlds');
        const expandButton = this.selector.querySelector('.expand-tlds-btn');
        
        if (expandedContainer) {
            expandedContainer.classList.remove('show');
            setTimeout(() => {
                expandedContainer.remove();
            }, 300);
        }
        
        if (expandButton) {
            expandButton.innerHTML = '<span>+</span> More TLDs';
        }
    }

    addExpandedStyles() {
        if (document.getElementById('expanded-tlds-styles')) return;

        const styles = document.createElement('style');
        styles.id = 'expanded-tlds-styles';
        styles.textContent = `
            .expanded-tlds {
                margin-top: 20px;
                padding: 20px;
                background: rgba(255, 255, 255, 0.03);
                border-radius: 12px;
                border: 1px solid rgba(255, 255, 255, 0.1);
                opacity: 0;
                transform: translateY(-10px);
                transition: all 0.3s ease;
            }
            
            .expanded-tlds.show {
                opacity: 1;
                transform: translateY(0);
            }
            
            .expanded-tlds-grid {
                display: grid;
                grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
                gap: 12px;
                margin-bottom: 15px;
            }
            
            .expanded-tld-btn {
                display: flex;
                flex-direction: column;
                align-items: flex-start;
                padding: 12px 16px;
                text-align: left;
                min-height: 60px;
                justify-content: center;
            }
            
            .expanded-tld-btn:hover {
                transform: translateY(-2px);
            }
            
            .tld-extension {
                font-weight: 700;
                font-size: 1rem;
                color: #ffffff;
                margin-bottom: 2px;
            }
            
            .tld-description {
                font-size: 0.75rem;
                color: rgba(255, 255, 255, 0.6);
                line-height: 1.2;
            }
            
            .close-expanded-btn {
                background: rgba(255, 255, 255, 0.1);
                border: 1px solid rgba(255, 255, 255, 0.2);
                color: rgba(255, 255, 255, 0.8);
                padding: 8px 16px;
                border-radius: 6px;
                cursor: pointer;
                font-size: 0.85rem;
                transition: all 0.3s ease;
                display: block;
                margin: 0 auto;
            }
            
            .close-expanded-btn:hover {
                background: rgba(255, 255, 255, 0.15);
                color: #ffffff;
            }
            
            @media (max-width: 768px) {
                .expanded-tlds-grid {
                    grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
                    gap: 10px;
                }
                
                .expanded-tld-btn {
                    min-height: 50px;
                    padding: 10px 12px;
                }
                
                .tld-extension {
                    font-size: 0.9rem;
                }
                
                .tld-description {
                    font-size: 0.7rem;
                }
            }
        `;
        document.head.appendChild(styles);
    }

    triggerChangeEvent() {
        // Create and dispatch custom event
        const event = new CustomEvent('tldSelectionChanged', {
            detail: {
                selectedTlds: [...this.selectedTlds],
                count: this.selectedTlds.length
            }
        });
        
        this.selector.dispatchEvent(event);
        
        // Update accessibility attributes
        this.updateAccessibilityAttributes();
    }

    updateAccessibilityAttributes() {
        const buttons = this.selector.querySelectorAll('.tld-btn');
        buttons.forEach(button => {
            if (button.classList.contains('expand-tlds-btn')) return;
            
            const isSelected = button.classList.contains('selected');
            button.setAttribute('aria-checked', isSelected);
        });
    }

    // Public methods
    getSelectedTlds() {
        return [...this.selectedTlds];
    }

    setSelectedTlds(tlds) {
        // Clear current selection
        this.selector.querySelectorAll('.tld-btn.selected').forEach(btn => {
            btn.classList.remove('selected');
        });
        
        this.selectedTlds = [];
        
        // Set new selection
        tlds.forEach(tld => {
            const button = this.selector.querySelector(`[data-tld="${tld}"]`);
            if (button) {
                button.classList.add('selected');
                this.selectedTlds.push(tld);
            }
        });
        
        // Ensure at least one TLD is selected
        if (this.selectedTlds.length === 0) {
            this.setSelectedTlds(['com']);
        }
        
        this.triggerChangeEvent();
    }

    selectAllPopular() {
        const popularTlds = this.availableTlds
            .filter(tldObj => tldObj.popular)
            .map(tldObj => tldObj.tld);
        
        this.setSelectedTlds(popularTlds);
        this.showNotification('Popular TLDs selected', 'success');
    }

    clearSelection() {
        // Keep at least .com selected
        this.setSelectedTlds(['com']);
        this.showNotification('Selection cleared (kept .com)', 'info');
    }

    showNotification(message, type = 'info') {
        // Use the global notification system if available
        if (window.jexApp && typeof window.jexApp.showNotification === 'function') {
            window.jexApp.showNotification(message, type);
        } else {
            console.log(`${type.toUpperCase()}: ${message}`);
        }
    }

    // Utility method to get TLD information
    getTldInfo(tld) {
        return this.availableTlds.find(tldObj => tldObj.tld === tld);
    }

    // Method to add custom TLD
    addCustomTld(tld, name, popular = false) {
        const exists = this.availableTlds.some(tldObj => tldObj.tld === tld);
        if (!exists) {
            this.availableTlds.push({ tld, name, popular });
            console.log(`Added custom TLD: .${tld}`);
        }
    }
}

// Export for use in other modules (if using modules)
if (typeof module !== 'undefined' && module.exports) {
    module.exports = TLDSelector;
}