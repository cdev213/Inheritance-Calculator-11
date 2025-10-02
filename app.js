// Application State
let currentPage = 1;
let applicationData = {
    law: '',
    deceased: {},
    heirs: [],
    wives: [],
    property: {},
    results: {}
};

// Legal Constants
const LEGAL_CONSTANTS = {
    HINDU_MARRIAGE_DATE: new Date('1955-05-18'),
    MUSLIM_MAX_WIVES: 4,
    CHRISTIAN_MAX_WIVES: 1,
    PARSI_MAX_WIVES: 1
};

// Legal Facts for Loading Tips
const LEGAL_FACTS = [
    "Hindu Succession Act was enacted in 1956 to provide equal rights to all heirs.",
    "Muslim law permits up to 4 wives simultaneously, with inheritance shares divided equally.",
    "Hindu law considers marriages after May 18, 1955 as void if existing wife is present.",
    "Christian and Parsi laws do not recognize polygamous marriages.",
    "Under Muslim law, widows get 1/8 share if children exist, 1/4 otherwise.",
    "Hindu widows collectively share one portion among all valid widows."
];

// Initialize Application
document.addEventListener('DOMContentLoaded', function() {
    initializeApplication();
    setupEventListeners();
    updateProgressBar();
});

function initializeApplication() {
    showPage(1);
    loadFromLocalStorage();
}

// Event Listeners Setup
function setupEventListeners() {
    // Navigation buttons
    document.getElementById('nextBtn1').addEventListener('click', () => validateAndProceed(1));
    document.getElementById('nextBtn2').addEventListener('click', () => validateAndProceed(2));
    document.getElementById('nextBtn3').addEventListener('click', () => validateAndProceed(3));
    document.getElementById('calculateBtn').addEventListener('click', () => calculateInheritance());
    
    // Previous buttons
    document.getElementById('prevBtn2').addEventListener('click', () => showPage(1));
    document.getElementById('prevBtn3').addEventListener('click', () => showPage(2));
    document.getElementById('prevBtn4').addEventListener('click', () => showPage(3));
    document.getElementById('prevBtn5').addEventListener('click', () => showPage(4));
    
    // Action buttons
    document.getElementById('printBtn').addEventListener('click', () => window.print());
    document.getElementById('newCalculationBtn').addEventListener('click', () => startNewCalculation());
    
    // Form change listeners
    document.querySelectorAll('input[name="law"]').forEach(radio => {
        radio.addEventListener('change', handleLawSelection);
    });
    
    document.querySelectorAll('input[name="gender"]').forEach(radio => {
        radio.addEventListener('change', handleGenderChange);
    });
    
    // Heir management
    document.getElementById('addHeirBtn').addEventListener('click', addHeir);
    document.getElementById('addWifeBtn').addEventListener('click', addWife);
    
    // Checkbox toggles
    document.getElementById('hasWill').addEventListener('change', toggleWillDetails);
    document.getElementById('hasDeductions').addEventListener('change', toggleDeductionDetails);
    
    // Modal handlers
    document.getElementById('closeErrorBtn').addEventListener('click', closeModal);
    document.getElementById('cancelConfirmBtn').addEventListener('click', closeModal);
    document.getElementById('proceedConfirmBtn').addEventListener('click', proceedWithCalculation);
}

// Page Navigation
function showPage(pageNumber) {
    document.querySelectorAll('.page').forEach(page => page.classList.remove('active'));
    document.getElementById(`page${pageNumber}`).classList.add('active');
    currentPage = pageNumber;
    updateProgressBar();
    
    // Page-specific initialization
    if (pageNumber === 2) initializePage2();
    if (pageNumber === 3) initializePage3();
    if (pageNumber === 4) initializePage4();
}

function updateProgressBar() {
    const progress = (currentPage / 5) * 100;
    document.getElementById('progressFill').style.width = `${progress}%`;
    document.getElementById('progressText').textContent = `Step ${currentPage} of 5`;
}

// Law Selection Handler
function handleLawSelection(event) {
    applicationData.law = event.target.value;
    document.getElementById('religionAtDeath').value = getLawDisplayName(event.target.value);
    saveToLocalStorage();
}

function getLawDisplayName(law) {
    const lawNames = {
        'hindu': 'Hindu Succession Act, 1956',
        'muslimSunni': 'Muslim Law (Sunni)',
        'muslimShia': 'Muslim Law (Shia)',
        'christian': 'Indian Succession Act (Christian)',
        'parsi': 'Indian Succession Act (Parsi)'
    };
    return lawNames[law] || '';
}

// Page 2 Initialization
function initializePage2() {
    const hinduSections = document.getElementById('hinduSections');
    if (applicationData.law === 'hindu') {
        hinduSections.classList.remove('hidden');
    } else {
        hinduSections.classList.add('hidden');
    }
}

function handleGenderChange(event) {
    const propertyTypeSection = document.querySelector('.property-type-section');
    const criticalValidation = document.querySelector('.critical-validation');
    
    if (event.target.value === 'male' && applicationData.law === 'hindu') {
        propertyTypeSection.style.display = 'block';
        criticalValidation.style.display = 'block';
    } else {
        propertyTypeSection.style.display = 'none';
        if (applicationData.law === 'hindu') {
            criticalValidation.style.display = 'block';
        } else {
            criticalValidation.style.display = 'none';
        }
    }
}

// Page 3 - Heirs Management
function initializePage3() {
    updateHeirsCounter();
    initializeWivesSection();
}

function initializeWivesSection() {
    const wivesSection = document.getElementById('wivesSection');
    const maritalStatus = document.getElementById('maritalStatus').value;
    
    if (maritalStatus === 'married' || maritalStatus === 'widowed') {
        wivesSection.classList.remove('hidden');
        if (applicationData.wives.length === 0) {
            addWife(); // Add first wife automatically
        }
    } else {
        wivesSection.classList.add('hidden');
    }
}

function addWife() {
    const maxWives = getMaxWivesForLaw();
    if (applicationData.wives.length >= maxWives) {
        showError(`${getLawDisplayName(applicationData.law)} law allows maximum ${maxWives} ${maxWives === 1 ? 'wife' : 'wives'}.`);
        return;
    }
    
    const wifeNumber = applicationData.wives.length + 1;
    const wife = {
        id: Date.now(),
        number: wifeNumber,
        name: '',
        marriageDate: '',
        remarried: false,
        valid: true
    };
    
    applicationData.wives.push(wife);
    renderWife(wife);
    updateWivesCounter();
    updateWivesSummary();
    saveToLocalStorage();
}

function renderWife(wife) {
    const container = document.getElementById('wivesContainer');
    const wifeDiv = document.createElement('div');
    wifeDiv.className = 'wife-entry';
    wifeDiv.setAttribute('data-wife-id', wife.id);
    
    wifeDiv.innerHTML = `
        <div class="wife-header">
            <span class="wife-number">Wife ${wife.number}</span>
            <button class="wife-delete" onclick="removeWife(${wife.id})">×</button>
        </div>
        <div class="wife-details">
            <div class="form-group">
                <label class="form-label">Name *</label>
                <input type="text" class="form-control" value="${wife.name}" 
                       onchange="updateWife(${wife.id}, 'name', this.value)" required>
            </div>
            <div class="form-group">
                <label class="form-label">Marriage Date *</label>
                <input type="date" class="form-control" value="${wife.marriageDate}" 
                       onchange="updateWife(${wife.id}, 'marriageDate', this.value)" required>
            </div>
        </div>
        <div class="form-group">
            <input type="checkbox" id="remarried-${wife.id}" ${wife.remarried ? 'checked' : ''} 
                   onchange="updateWife(${wife.id}, 'remarried', this.checked)">
            <label for="remarried-${wife.id}">Has remarried after husband's death</label>
        </div>
        <div class="wife-validation" id="validation-${wife.id}"></div>
    `;
    
    container.appendChild(wifeDiv);
    validateWife(wife);
}

function updateWife(wifeId, field, value) {
    const wife = applicationData.wives.find(w => w.id === wifeId);
    if (wife) {
        wife[field] = value;
        if (field === 'marriageDate') {
            validateWife(wife);
        }
        updateWivesSummary();
        saveToLocalStorage();
    }
}

function removeWife(wifeId) {
    applicationData.wives = applicationData.wives.filter(w => w.id !== wifeId);
    document.querySelector(`[data-wife-id="${wifeId}"]`).remove();
    
    // Renumber remaining wives
    applicationData.wives.forEach((wife, index) => {
        wife.number = index + 1;
        const wifeElement = document.querySelector(`[data-wife-id="${wife.id}"] .wife-number`);
        if (wifeElement) {
            wifeElement.textContent = `Wife ${wife.number}`;
        }
    });
    
    updateWivesCounter();
    updateWivesSummary();
    saveToLocalStorage();
}

function validateWife(wife) {
    const validationDiv = document.getElementById(`validation-${wife.id}`);
    if (!validationDiv) return;
    
    let isValid = true;
    let message = '';
    
    if (applicationData.law === 'hindu' && wife.marriageDate) {
        const marriageDate = new Date(wife.marriageDate);
        const pre1955Marriages = document.querySelector('input[name="pre1955Marriages"]:checked')?.value;
        
        if (marriageDate >= LEGAL_CONSTANTS.HINDU_MARRIAGE_DATE && 
            applicationData.wives.length > 1 && 
            pre1955Marriages !== 'yes') {
            isValid = false;
            message = 'Invalid - married after May 18, 1955 (Hindu Marriage Act)';
        } else {
            message = 'Valid marriage';
        }
    } else if (applicationData.law.includes('muslim')) {
        message = 'Valid marriage (Islamic law permits up to 4 wives)';
    } else if (applicationData.law === 'christian' || applicationData.law === 'parsi') {
        if (applicationData.wives.length > 1) {
            isValid = false;
            message = 'Invalid - Polygamy not allowed';
        } else {
            message = 'Valid marriage';
        }
    }
    
    wife.valid = isValid;
    validationDiv.className = `wife-validation ${isValid ? 'valid' : 'invalid'}`;
    validationDiv.innerHTML = `${isValid ? '✅' : '⚠️'} ${message}`;
}

function updateWivesCounter() {
    const wivesCountSpan = document.getElementById('wivesCount');
    const count = applicationData.wives.length;
    
    if (count > 0) {
        wivesCountSpan.classList.remove('hidden');
        wivesCountSpan.textContent = `Wives: ${count}`;
    } else {
        wivesCountSpan.classList.add('hidden');
    }
}

function updateWivesSummary() {
    const summaryDiv = document.getElementById('wivesSummary');
    const validWives = applicationData.wives.filter(w => w.valid).length;
    const invalidWives = applicationData.wives.length - validWives;
    
    summaryDiv.innerHTML = `
        <div class="wives-summary-card">
            <div class="summary-item">
                <span>Total wives:</span>
                <span>${applicationData.wives.length}</span>
            </div>
            <div class="summary-item">
                <span>Valid wives:</span>
                <span class="text-success">${validWives}</span>
            </div>
            ${invalidWives > 0 ? `
            <div class="summary-item">
                <span>Invalid wives:</span>
                <span class="text-error">${invalidWives}</span>
            </div>` : ''}
        </div>
    `;
}

function getMaxWivesForLaw() {
    switch (applicationData.law) {
        case 'hindu':
            return 10; // Theoretically unlimited for pre-1955 marriages
        case 'muslimSunni':
        case 'muslimShia':
            return LEGAL_CONSTANTS.MUSLIM_MAX_WIVES;
        case 'christian':
        case 'parsi':
            return 1;
        default:
            return 1;
    }
}

// Regular Heirs Management
function addHeir() {
    const heir = {
        id: Date.now(),
        relationship: '',
        name: '',
        age: '',
        gender: ''
    };
    
    applicationData.heirs.push(heir);
    renderHeir(heir);
    updateHeirsCounter();
    saveToLocalStorage();
}

function renderHeir(heir) {
    const container = document.getElementById('heirsContainer');
    const heirDiv = document.createElement('div');
    heirDiv.className = 'heir-entry';
    heirDiv.setAttribute('data-heir-id', heir.id);
    
    heirDiv.innerHTML = `
        <div class="heir-header">
            <span>Heir ${applicationData.heirs.length}</span>
            <button class="heir-delete" onclick="removeHeir(${heir.id})">×</button>
        </div>
        <div class="heir-details">
            <div class="form-group">
                <label class="form-label">Relationship *</label>
                <select class="form-control" onchange="updateHeir(${heir.id}, 'relationship', this.value)" required>
                    <option value="">Select relationship</option>
                    <option value="son">Son</option>
                    <option value="daughter">Daughter</option>
                    <option value="father">Father</option>
                    <option value="mother">Mother</option>
                    <option value="son-of-predeceased-son">Son of predeceased son</option>
                    <option value="daughter-of-predeceased-son">Daughter of predeceased son</option>
                    <option value="son-of-predeceased-daughter">Son of predeceased daughter</option>
                    <option value="daughter-of-predeceased-daughter">Daughter of predeceased daughter</option>
                    <option value="widow-of-predeceased-son">Widow of predeceased son</option>
                </select>
            </div>
            <div class="form-group">
                <label class="form-label">Name *</label>
                <input type="text" class="form-control" value="${heir.name}" 
                       onchange="updateHeir(${heir.id}, 'name', this.value)" required>
            </div>
            <div class="form-group">
                <label class="form-label">Age</label>
                <input type="number" class="form-control" value="${heir.age}" min="0" max="120"
                       onchange="updateHeir(${heir.id}, 'age', this.value)">
            </div>
        </div>
    `;
    
    container.appendChild(heirDiv);
}

function updateHeir(heirId, field, value) {
    const heir = applicationData.heirs.find(h => h.id === heirId);
    if (heir) {
        heir[field] = value;
        
        // Auto-set gender based on relationship
        if (field === 'relationship') {
            heir.gender = getGenderFromRelationship(value);
        }
        
        saveToLocalStorage();
    }
}

function removeHeir(heirId) {
    applicationData.heirs = applicationData.heirs.filter(h => h.id !== heirId);
    document.querySelector(`[data-heir-id="${heirId}"]`).remove();
    updateHeirsCounter();
    saveToLocalStorage();
}

function getGenderFromRelationship(relationship) {
    const maleRelationships = ['son', 'father', 'son-of-predeceased-son', 'son-of-predeceased-daughter'];
    const femaleRelationships = ['daughter', 'mother', 'daughter-of-predeceased-son', 'daughter-of-predeceased-daughter', 'widow-of-predeceased-son'];
    
    if (maleRelationships.includes(relationship)) return 'male';
    if (femaleRelationships.includes(relationship)) return 'female';
    return '';
}

function updateHeirsCounter() {
    const totalHeirs = applicationData.heirs.length + applicationData.wives.length;
    document.getElementById('heirsCount').textContent = `Total heirs: ${totalHeirs}`;
}

// Page 4 Initialization
function initializePage4() {
    const hinduFemaleSection = document.getElementById('hinduFemaleSection');
    const muslimWillSection = document.getElementById('muslimWillSection');
    
    // Show Hindu female section if applicable
    const gender = document.querySelector('input[name="gender"]:checked')?.value;
    if (applicationData.law === 'hindu' && gender === 'female') {
        hinduFemaleSection.classList.remove('hidden');
    } else {
        hinduFemaleSection.classList.add('hidden');
    }
    
    // Show Muslim will section
    if (applicationData.law.includes('muslim')) {
        muslimWillSection.classList.remove('hidden');
    } else {
        muslimWillSection.classList.add('hidden');
    }
}

function toggleWillDetails(event) {
    const willDetails = document.getElementById('willDetails');
    if (event.target.checked) {
        willDetails.classList.remove('hidden');
    } else {
        willDetails.classList.add('hidden');
    }
}

function toggleDeductionDetails(event) {
    const deductionsDetails = document.getElementById('deductionsDetails');
    if (event.target.checked) {
        deductionsDetails.classList.remove('hidden');
    } else {
        deductionsDetails.classList.add('hidden');
    }
}

// Validation Functions
function validateAndProceed(currentPageNum) {
    if (validateCurrentPage(currentPageNum)) {
        saveFormData(currentPageNum);
        showPage(currentPageNum + 1);
    }
}

function validateCurrentPage(pageNum) {
    switch (pageNum) {
        case 1:
            return validatePage1();
        case 2:
            return validatePage2();
        case 3:
            return validatePage3();
        default:
            return true;
    }
}

function validatePage1() {
    const selectedLaw = document.querySelector('input[name="law"]:checked');
    if (!selectedLaw) {
        showError('Please select an applicable succession law.');
        return false;
    }
    return true;
}

function validatePage2() {
    const requiredFields = ['deceasedName', 'dateOfDeath', 'maritalStatus'];
    const genderChecked = document.querySelector('input[name="gender"]:checked');
    
    if (!genderChecked) {
        showError('Please select gender.');
        return false;
    }
    
    for (const fieldId of requiredFields) {
        const field = document.getElementById(fieldId);
        if (!field.value.trim()) {
            showError(`Please fill in ${field.previousElementSibling.textContent.replace('*', '')}.`);
            return false;
        }
    }
    
    // Hindu-specific validation
    if (applicationData.law === 'hindu') {
        const pre1955 = document.querySelector('input[name="pre1955Marriages"]:checked');
        if (!pre1955) {
            showError('Please answer the pre-1955 marriages question.');
            return false;
        }
    }
    
    return true;
}

function validatePage3() {
    const totalHeirs = applicationData.heirs.length + applicationData.wives.length;
    
    if (totalHeirs === 0) {
        showError('Please add at least one heir.');
        return false;
    }
    
    // Validate wives
    for (const wife of applicationData.wives) {
        if (!wife.name.trim()) {
            showError('Please fill in all wife names.');
            return false;
        }
        if (!wife.marriageDate) {
            showError('Please provide marriage dates for all wives.');
            return false;
        }
    }
    
    // Validate heirs
    for (const heir of applicationData.heirs) {
        if (!heir.name.trim() || !heir.relationship) {
            showError('Please complete all heir information.');
            return false;
        }
    }
    
    // Multiple wives validation
    if (applicationData.wives.length > 1) {
        return validateMultipleWives();
    }
    
    return true;
}

function validateMultipleWives() {
    const validWives = applicationData.wives.filter(w => w.valid);
    
    if (applicationData.law === 'christian' || applicationData.law === 'parsi') {
        showError(`${getLawDisplayName(applicationData.law)} does not recognize polygamous marriages.`);
        return false;
    }
    
    if (applicationData.law.includes('muslim') && applicationData.wives.length > LEGAL_CONSTANTS.MUSLIM_MAX_WIVES) {
        showError(`Muslim law permits maximum ${LEGAL_CONSTANTS.MUSLIM_MAX_WIVES} wives.`);
        return false;
    }
    
    if (validWives.length === 0) {
        showError('No valid wives found based on marriage dates and applicable law.');
        return false;
    }
    
    return true;
}

// Form Data Management
function saveFormData(pageNum) {
    switch (pageNum) {
        case 1:
            applicationData.law = document.querySelector('input[name="law"]:checked').value;
            break;
        case 2:
            applicationData.deceased = {
                name: document.getElementById('deceasedName').value,
                gender: document.querySelector('input[name="gender"]:checked').value,
                dateOfDeath: document.getElementById('dateOfDeath').value,
                maritalStatus: document.getElementById('maritalStatus').value,
                religion: document.getElementById('religionAtDeath').value,
                propertyType: document.querySelector('input[name="propertyType"]:checked')?.value,
                pre1955Marriages: document.querySelector('input[name="pre1955Marriages"]:checked')?.value
            };
            break;
        case 4:
            applicationData.property = {
                totalEstate: parseFloat(document.getElementById('totalEstate').value) || 0,
                propertySource: document.querySelector('input[name="propertySource"]:checked')?.value,
                hasWill: document.getElementById('hasWill')?.checked,
                willAmount: parseFloat(document.getElementById('willAmount')?.value) || 0,
                willBeneficiaries: document.getElementById('willBeneficiaries')?.value,
                hasDeductions: document.getElementById('hasDeductions')?.checked,
                deductionAmount: parseFloat(document.getElementById('deductionAmount')?.value) || 0
            };
            break;
    }
    saveToLocalStorage();
}

// Calculation Engine
function calculateInheritance() {
    if (!validatePage4()) return;
    
    saveFormData(4);
    
    // Show confirmation modal for multiple wives
    if (applicationData.wives.length > 1) {
        showMultipleWivesConfirmation();
        return;
    }
    
    performCalculation();
}

function validatePage4() {
    const totalEstate = document.getElementById('totalEstate').value;
    if (!totalEstate || parseFloat(totalEstate) <= 0) {
        showError('Please enter a valid estate value.');
        return false;
    }
    
    // Validate will amount for Muslims
    if (applicationData.law.includes('muslim') && document.getElementById('hasWill')?.checked) {
        const willAmount = parseFloat(document.getElementById('willAmount')?.value) || 0;
        const totalEstate = parseFloat(document.getElementById('totalEstate').value);
        
        if (willAmount > totalEstate / 3) {
            showError('Bequest cannot exceed 1/3 of estate without heirs\' consent.');
            return false;
        }
    }
    
    return true;
}

function showMultipleWivesConfirmation() {
    const validWives = applicationData.wives.filter(w => w.valid).length;
    const invalidWives = applicationData.wives.length - validWives;
    
    const confirmationMessage = document.getElementById('confirmationMessage');
    confirmationMessage.innerHTML = `
        <p>You have added <strong>${applicationData.wives.length} wives</strong>:</p>
        <ul>
            <li>Valid wives: <span class="text-success">${validWives}</span></li>
            ${invalidWives > 0 ? `<li>Invalid wives: <span class="text-error">${invalidWives}</span></li>` : ''}
        </ul>
        <p>Only valid wives will receive inheritance shares. Continue with calculation?</p>
    `;
    
    showModal('confirmationModal');
}

function proceedWithCalculation() {
    closeModal();
    performCalculation();
}

function performCalculation() {
    showLoadingModal();
    
    // Simulate calculation delay with legal facts
    let factIndex = 0;
    const factInterval = setInterval(() => {
        document.getElementById('loadingTip').textContent = LEGAL_FACTS[factIndex];
        factIndex = (factIndex + 1) % LEGAL_FACTS.length;
    }, 1000);
    
    setTimeout(() => {
        clearInterval(factInterval);
        closeModal();
        
        try {
            const results = performLegalCalculation();
            applicationData.results = results;
            displayResults();
            showPage(5);
        } catch (error) {
            showError('Calculation error: ' + error.message);
        }
    }, 3000);
}

// Legal Calculation Functions
function performLegalCalculation() {
    const { law, deceased, wives, heirs, property } = applicationData;
    
    switch (law) {
        case 'hindu':
            return calculateHinduInheritance();
        case 'muslimSunni':
            return calculateMuslimSunniInheritance();
        case 'muslimShia':
            return calculateMuslimShiaInheritance();
        case 'christian':
            return calculateChristianInheritance();
        case 'parsi':
            return calculateParsiInheritance();
        default:
            throw new Error('Unknown succession law');
    }
}

function calculateHinduInheritance() {
    const validWives = applicationData.wives.filter(w => w.valid);
    const totalEstate = applicationData.property.totalEstate - (applicationData.property.deductionAmount || 0);
    const heirs = [...validWives.map(w => ({...w, relationship: 'widow'})), ...applicationData.heirs];
    
    // Calculate shares based on Section 8-10 HSA
    let totalShares = 0;
    const heirShares = [];
    
    // Count shares: All valid widows get ONE collective share
    if (validWives.length > 0) {
        totalShares += 1; // One share for all widows collectively
    }
    
    // Count other heirs
    for (const heir of applicationData.heirs) {
        totalShares += 1;
    }
    
    const shareValue = totalEstate / totalShares;
    
    // Distribute widow share among all valid wives
    if (validWives.length > 0) {
        const individualWidowShare = shareValue / validWives.length;
        for (const wife of validWives) {
            heirShares.push({
                name: wife.name,
                relationship: 'Widow',
                share: individualWidowShare,
                fraction: `1/${totalShares} ÷ ${validWives.length}`,
                percentage: (individualWidowShare / totalEstate) * 100,
                category: 'widow'
            });
        }
    }
    
    // Distribute shares to other heirs
    for (const heir of applicationData.heirs) {
        heirShares.push({
            name: heir.name,
            relationship: formatRelationship(heir.relationship),
            share: shareValue,
            fraction: `1/${totalShares}`,
            percentage: (shareValue / totalEstate) * 100,
            category: getHeirCategory(heir.relationship)
        });
    }
    
    return {
        totalEstate,
        heirShares,
        multipleWives: validWives.length > 1,
        invalidWives: applicationData.wives.filter(w => !w.valid),
        legalBasis: 'Hindu Succession Act, 1956 - Sections 8-10'
    };
}

function calculateMuslimSunniInheritance() {
    const validWives = applicationData.wives.filter(w => w.valid);
    const totalEstate = applicationData.property.totalEstate - (applicationData.property.deductionAmount || 0);
    const hasChildren = applicationData.heirs.some(h => h.relationship.includes('son') || h.relationship.includes('daughter'));
    
    const heirShares = [];
    let remainingEstate = totalEstate;
    
    // Deduct bequest if applicable
    if (applicationData.property.hasWill && applicationData.property.willAmount > 0) {
        remainingEstate -= applicationData.property.willAmount;
    }
    
    // Calculate widow shares: 1/8 if children exist, 1/4 otherwise
    if (validWives.length > 0) {
        const totalWidowShare = hasChildren ? remainingEstate / 8 : remainingEstate / 4;
        const individualWidowShare = totalWidowShare / validWives.length;
        
        for (const wife of validWives) {
            heirShares.push({
                name: wife.name,
                relationship: 'Widow',
                share: individualWidowShare,
                fraction: hasChildren ? `(1/8) ÷ ${validWives.length}` : `(1/4) ÷ ${validWives.length}`,
                percentage: (individualWidowShare / totalEstate) * 100,
                category: 'widow'
            });
        }
        
        remainingEstate -= totalWidowShare;
    }
    
    // Distribute remaining estate among other heirs according to Sunni law
    const sons = applicationData.heirs.filter(h => h.relationship === 'son');
    const daughters = applicationData.heirs.filter(h => h.relationship === 'daughter');
    const parents = applicationData.heirs.filter(h => h.relationship === 'father' || h.relationship === 'mother');
    
    // Calculate residuary shares (sons get double daughters)
    if (sons.length > 0 || daughters.length > 0) {
        const totalChildShares = sons.length * 2 + daughters.length;
        const childShareUnit = remainingEstate / totalChildShares;
        
        for (const son of sons) {
            heirShares.push({
                name: son.name,
                relationship: 'Son',
                share: childShareUnit * 2,
                fraction: `2 shares of ${totalChildShares}`,
                percentage: (childShareUnit * 2 / totalEstate) * 100,
                category: 'child'
            });
        }
        
        for (const daughter of daughters) {
            heirShares.push({
                name: daughter.name,
                relationship: 'Daughter',
                share: childShareUnit,
                fraction: `1 share of ${totalChildShares}`,
                percentage: (childShareUnit / totalEstate) * 100,
                category: 'child'
            });
        }
    }
    
    // Add parents with fixed shares (simplified)
    for (const parent of parents) {
        const parentShare = remainingEstate / 6; // 1/6 each (simplified)
        heirShares.push({
            name: parent.name,
            relationship: formatRelationship(parent.relationship),
            share: parentShare,
            fraction: '1/6',
            percentage: (parentShare / totalEstate) * 100,
            category: 'parent'
        });
    }
    
    return {
        totalEstate,
        heirShares,
        multipleWives: validWives.length > 1,
        invalidWives: applicationData.wives.filter(w => !w.valid),
        legalBasis: 'Muslim Personal Law (Shariat) - Sunni School'
    };
}

function calculateMuslimShiaInheritance() {
    // Similar to Sunni but with different rules for grandchildren and siblings
    return calculateMuslimSunniInheritance(); // Simplified for this demo
}

function calculateChristianInheritance() {
    if (applicationData.wives.length > 1) {
        throw new Error('Christian law does not recognize polygamous marriages');
    }
    
    const totalEstate = applicationData.property.totalEstate - (applicationData.property.deductionAmount || 0);
    const spouse = applicationData.wives[0];
    const children = applicationData.heirs.filter(h => h.relationship === 'son' || h.relationship === 'daughter');
    
    const heirShares = [];
    
    if (spouse && children.length > 0) {
        // Section 33: Widow gets 1/3, children share 2/3 equally
        heirShares.push({
            name: spouse.name,
            relationship: 'Widow',
            share: totalEstate / 3,
            fraction: '1/3',
            percentage: 33.33,
            category: 'widow'
        });
        
        const childShare = (totalEstate * 2/3) / children.length;
        for (const child of children) {
            heirShares.push({
                name: child.name,
                relationship: formatRelationship(child.relationship),
                share: childShare,
                fraction: `2/3 ÷ ${children.length}`,
                percentage: (childShare / totalEstate) * 100,
                category: 'child'
            });
        }
    } else if (spouse && children.length === 0) {
        // Section 33: Widow gets 1/2, kindred get 1/2
        heirShares.push({
            name: spouse.name,
            relationship: 'Widow',
            share: totalEstate / 2,
            fraction: '1/2',
            percentage: 50,
            category: 'widow'
        });
    }
    
    return {
        totalEstate,
        heirShares,
        multipleWives: false,
        invalidWives: [],
        legalBasis: 'Indian Succession Act - Sections 33-48'
    };
}

function calculateParsiInheritance() {
    if (applicationData.wives.length > 1) {
        throw new Error('Parsi law does not recognize polygamous marriages');
    }
    
    const totalEstate = applicationData.property.totalEstate - (applicationData.property.deductionAmount || 0);
    const spouse = applicationData.wives[0];
    const children = applicationData.heirs.filter(h => h.relationship === 'son' || h.relationship === 'daughter');
    
    const heirShares = [];
    
    if (spouse && children.length > 0) {
        // Section 51: Spouse and each child share equally
        const totalShares = 1 + children.length; // 1 for spouse + children
        const shareValue = totalEstate / totalShares;
        
        heirShares.push({
            name: spouse.name,
            relationship: 'Widow',
            share: shareValue,
            fraction: `1/${totalShares}`,
            percentage: (shareValue / totalEstate) * 100,
            category: 'widow'
        });
        
        for (const child of children) {
            heirShares.push({
                name: child.name,
                relationship: formatRelationship(child.relationship),
                share: shareValue,
                fraction: `1/${totalShares}`,
                percentage: (shareValue / totalEstate) * 100,
                category: 'child'
            });
        }
    }
    
    return {
        totalEstate,
        heirShares,
        multipleWives: false,
        invalidWives: [],
        legalBasis: 'Indian Succession Act - Sections 50-56'
    };
}

// Helper Functions
function formatRelationship(relationship) {
    return relationship.split('-').map(word => 
        word.charAt(0).toUpperCase() + word.slice(1)
    ).join(' ');
}

function getHeirCategory(relationship) {
    if (relationship.includes('son') || relationship.includes('daughter')) return 'child';
    if (relationship.includes('father') || relationship.includes('mother')) return 'parent';
    return 'other';
}

// Results Display
function displayResults() {
    displayResultsSummary();
    displayResultsBreakdown();
    createResultsChart();
}

function displayResultsSummary() {
    const { results } = applicationData;
    const validWives = applicationData.wives.filter(w => w.valid).length;
    const totalHeirs = results.heirShares.length;
    
    const summaryHtml = `
        <div class="summary-card">
            <div class="summary-value">₹${results.totalEstate.toLocaleString('en-IN')}</div>
            <div class="summary-label">Total Estate Value</div>
        </div>
        <div class="summary-card">
            <div class="summary-value">${totalHeirs}</div>
            <div class="summary-label">Total Heirs</div>
        </div>
        <div class="summary-card">
            <div class="summary-value">${validWives}</div>
            <div class="summary-label">${results.multipleWives ? 'Valid Wives' : 'Wives'}</div>
        </div>
        <div class="summary-card">
            <div class="summary-value">${getLawDisplayName(applicationData.law)}</div>
            <div class="summary-label">Applicable Law</div>
        </div>
    `;
    
    document.getElementById('resultsSummary').innerHTML = summaryHtml;
}

function displayResultsBreakdown() {
    const { results } = applicationData;
    let breakdownHtml = '';
    
    // Special multiple wives section
    if (results.multipleWives) {
        const widows = results.heirShares.filter(h => h.category === 'widow');
        const collectiveShare = widows.reduce((sum, w) => sum + w.share, 0);
        
        breakdownHtml += `
            <div class="multiple-wives-section">
                <h3>Widow Distribution (Multiple Wives)</h3>
                <p>All valid widows collectively receive one share under ${results.legalBasis}</p>
                <div class="collective-share">
                    <h4>Combined widow share: ₹${collectiveShare.toLocaleString('en-IN')} (${((collectiveShare / results.totalEstate) * 100).toFixed(1)}% of total estate)</h4>
                </div>
                <div class="individual-wife-shares">
                    ${widows.map(widow => `
                        <div class="individual-wife">
                            <span><strong>${widow.name}</strong> (${widow.relationship})</span>
                            <span>₹${widow.share.toLocaleString('en-IN')} (${widow.percentage.toFixed(1)}%)</span>
                        </div>
                    `).join('')}
                </div>
                ${results.invalidWives.length > 0 ? `
                    <div class="individual-wife-shares">
                        <h5>Invalid Wives (No Inheritance Rights):</h5>
                        ${results.invalidWives.map(wife => `
                            <div class="individual-wife invalid">
                                <span><strong>${wife.name}</strong> (Invalid - married after 1955)</span>
                                <span>₹0</span>
                            </div>
                        `).join('')}
                    </div>
                ` : ''}
            </div>
        `;
    }
    
    // Regular heir cards
    const nonWidowHeirs = results.heirShares.filter(h => h.category !== 'widow');
    if (nonWidowHeirs.length > 0 || !results.multipleWives) {
        const allHeirs = results.multipleWives ? nonWidowHeirs : results.heirShares;
        
        breakdownHtml += allHeirs.map(heir => `
            <div class="heir-result-card ${heir.category}">
                <div class="heir-result-header">
                    <div>
                        <div class="heir-name">${heir.name}</div>
                    </div>
                    <div class="heir-relationship">${heir.relationship}</div>
                </div>
                <div class="heir-share-details">
                    <div class="share-item">
                        <div class="share-value">${heir.fraction}</div>
                        <div class="share-label">Share Fraction</div>
                    </div>
                    <div class="share-item">
                        <div class="share-value">${heir.percentage.toFixed(1)}%</div>
                        <div class="share-label">Percentage</div>
                    </div>
                    <div class="share-item">
                        <div class="share-value">₹${heir.share.toLocaleString('en-IN')}</div>
                        <div class="share-label">Amount</div>
                    </div>
                </div>
            </div>
        `).join('');
    }
    
    document.getElementById('resultsBreakdown').innerHTML = breakdownHtml;
}

function createResultsChart() {
    const { results } = applicationData;
    const ctx = document.getElementById('resultsChart').getContext('2d');
    
    const labels = results.heirShares.map(heir => heir.name);
    const data = results.heirShares.map(heir => heir.share);
    const colors = ['#1FB8CD', '#FFC185', '#B4413C', '#ECEBD5', '#5D878F', '#DB4545', '#D2BA4C', '#964325', '#944454', '#13343B'];
    
    new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: data,
                backgroundColor: colors.slice(0, data.length),
                borderWidth: 2,
                borderColor: '#ffffff'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom'
                },
                title: {
                    display: true,
                    text: 'Inheritance Distribution'
                }
            }
        }
    });
}

// Modal Functions
function showModal(modalId) {
    document.getElementById(modalId).classList.remove('hidden');
}

function closeModal() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.classList.add('hidden');
    });
}

function showError(message) {
    document.getElementById('errorMessage').textContent = message;
    showModal('errorModal');
}

function showLoadingModal() {
    showModal('loadingModal');
}

// Utility Functions
function startNewCalculation() {
    applicationData = {
        law: '',
        deceased: {},
        heirs: [],
        wives: [],
        property: {},
        results: {}
    };
    
    // Clear all forms
    document.querySelectorAll('input, select, textarea').forEach(input => {
        if (input.type === 'radio' || input.type === 'checkbox') {
            input.checked = false;
        } else {
            input.value = '';
        }
    });
    
    // Clear dynamic content
    document.getElementById('wivesContainer').innerHTML = '';
    document.getElementById('heirsContainer').innerHTML = '';
    
    // Reset counters
    updateHeirsCounter();
    updateWivesCounter();
    
    // Clear local storage
    localStorage.removeItem('inheritanceCalculatorData');
    
    showPage(1);
}

function saveToLocalStorage() {
    try {
        localStorage.setItem('inheritanceCalculatorData', JSON.stringify(applicationData));
    } catch (error) {
        console.warn('Could not save to localStorage:', error);
    }
}

function loadFromLocalStorage() {
    try {
        const saved = localStorage.getItem('inheritanceCalculatorData');
        if (saved) {
            applicationData = JSON.parse(saved);
            // Restore form states if needed
        }
    } catch (error) {
        console.warn('Could not load from localStorage:', error);
    }
}