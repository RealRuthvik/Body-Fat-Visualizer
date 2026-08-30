document.addEventListener("DOMContentLoaded", function() {
    const slider = document.getElementById('bf-slider');
    const display = document.getElementById('bf-display');
    const bodyImage = document.getElementById('body-image');
    const genderRadios = document.getElementsByName('gender');
    const bfDescription = document.getElementById('bf-description');
    
    // Calculator elements
    const ageInput = document.getElementById('calc-age');
    const heightInput = document.getElementById('calc-height');
    const heightInInput = document.getElementById('calc-height-in');
    const weightInput = document.getElementById('calc-weight');
    const heightUnit = document.getElementById('height-unit');
    const weightUnit = document.getElementById('weight-unit');
    const bmiResult = document.getElementById('bmi-result');
    const bmrResult = document.getElementById('bmr-result');
    const labelSpans = document.querySelectorAll('.slider-labels span');
    
    // The possible body fat percentages corresponding to the slider values (0 to 6)
    const sliderLabels = ['< 10', '10', '15', '25', '35', '45', '> 45'];
    const imageKeys = [5, 10, 15, 25, 35, 45, 60];
    
    // Toggle gender on image click
    bodyImage.addEventListener('click', function() {
        if (genderRadios[0].checked) {
            genderRadios[1].checked = true;
        } else {
            genderRadios[0].checked = true;
        }
        updateVisualizer();
    });
    bodyImage.style.cursor = 'pointer';
    
    function updateVisualizer() {
        const sliderValue = parseInt(slider.value, 10);
        const labelText = sliderLabels[sliderValue];
        const imageKey = imageKeys[sliderValue];
        
        let selectedGender = 'male';
        for (let radio of genderRadios) {
            if (radio.checked) {
                selectedGender = radio.value;
                break;
            }
        }
        
        // Update display text
        display.textContent = labelText + '% Body Fat';
        
        // Update image
        const imageName = bodyFatData[selectedGender][imageKey];
        // The images are in the static/images/ folder
        bodyImage.src = '/static/images/' + imageName;
        
        // Update description
        bfDescription.textContent = bodyFatText[selectedGender][labelText];
        
        // Update label colors
        labelSpans.forEach(span => {
            span.style.color = '#555';
            span.style.fontWeight = 'normal';
            span.title = '';
        });
        
        // Red for extremes
        labelSpans[0].style.color = 'red';
        labelSpans[0].title = 'Extremely unhealthy';
        labelSpans[6].style.color = 'red';
        labelSpans[6].title = 'Extremely unhealthy';
        
        // Green for ideal
        if (selectedGender === 'female') {
            labelSpans[3].style.color = 'green';
            labelSpans[3].style.fontWeight = 'bold';
            labelSpans[3].title = 'Ideal body fat percentage for normal woman';
        } else {
            labelSpans[2].style.color = 'green';
            labelSpans[2].style.fontWeight = 'bold';
            labelSpans[2].title = 'Ideal body fat percentage for normal man';
        }
        
        // Calculate stats
        calculateStats(selectedGender);
    }
    
    function calculateStats(gender) {
        const age = parseFloat(ageInput.value);
        
        let heightCm = parseFloat(heightInput.value);
        if (heightUnit.value === 'ft') {
            const ft = heightCm || 0;
            const ins = parseFloat(heightInInput.value) || 0;
            heightCm = (ft * 30.48) + (ins * 2.54);
        }
        
        let weightKg = parseFloat(weightInput.value);
        if (weightUnit.value === 'lbs') {
            weightKg = weightKg / 2.20462;
        }

        if (!age || !heightCm || !weightKg) {
            bmiResult.textContent = '--';
            bmrResult.textContent = '--';
            return;
        }

        // BMI Calculation
        const heightM = heightCm / 100;
        const bmi = weightKg / (heightM * heightM);
        bmiResult.textContent = bmi.toFixed(1);
        
        if (bmi < 18.5) {
            bmiResult.style.color = '#d4af37'; // Darker yellow for visibility
        } else if (bmi < 25) {
            bmiResult.style.color = '#00aa00'; // Normal
        } else if (bmi < 30) {
            bmiResult.style.color = '#ff8c00'; // Overweight
        } else {
            bmiResult.style.color = '#cc0000'; // Obese
        }

        // BMR Calculation (Mifflin-St Jeor)
        let bmr = (10 * weightKg) + (6.25 * heightCm) - (5 * age);
        if (gender === 'male') {
            bmr += 5;
        } else {
            bmr -= 161;
        }
        bmrResult.textContent = Math.round(bmr);
    }

    // Handle unit changes
    heightUnit.addEventListener('change', function() {
        if (this.value === 'ft') {
            heightInInput.style.display = 'block';
            heightInput.value = Math.floor((parseFloat(heightInput.value) || 175) / 30.48);
            heightInInput.value = 0;
        } else {
            heightInInput.style.display = 'none';
            const ft = parseFloat(heightInput.value) || 0;
            const ins = parseFloat(heightInInput.value) || 0;
            heightInput.value = Math.round((ft * 30.48) + (ins * 2.54));
        }
        updateVisualizer();
    });
    
    weightUnit.addEventListener('change', function() {
        if (this.value === 'lbs') {
            weightInput.value = Math.round((parseFloat(weightInput.value) || 70) * 2.20462);
        } else {
            weightInput.value = Math.round((parseFloat(weightInput.value) || 154) / 2.20462);
        }
        updateVisualizer();
    });

    // Attach event listeners
    slider.addEventListener('input', updateVisualizer);
    
    [ageInput, heightInput, heightInInput, weightInput].forEach(input => {
        input.addEventListener('input', updateVisualizer);
    });
    
    for (let radio of genderRadios) {
        radio.addEventListener('change', updateVisualizer);
    }
    
    // Initialize
    updateVisualizer();
});
