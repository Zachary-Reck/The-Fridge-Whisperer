const fridgeText = document.querySelector('.fridge-text');
// const magnetColors = ['#ff0700', '#00ff65', '#ffef00', '#00b4ff', '#ff00c9', '#ff6d00'];
let colorBag;
refillColorBag();
let lastColor = null;

function randomColor(){
    if(colorBag.length === 0){
        refillColorBag();
    }

    const index = Math.floor(Math.random() * colorBag.length);
    const color = colorBag.splice(index, 1)[0];
    return color;
}

function randomAngle(){
    const angle = Math.floor(Math.random() * 12) - 6;
    return angle;
}

function randomVerticalOffset(){
    const verticalOffset = Math.floor(Math.random() * 3) - 1.5;
    return verticalOffset;
}

function randomPercentage(){
    const percentage = Math.floor(Math.random() * 100);
    return percentage;
}

function addStyling(item){
    if (item !== ' ') {
        item = item.toLowerCase();
        let span = document.createElement('span');
        span.textContent = item;
        span.style.transform = 'rotate(' + randomAngle() + 'deg)';
        
        span.style.top = randomVerticalOffset() + 'vmin';
        span.style.color = randomColor();
        if (item === 'i' || item === 'j') {
            span.classList.add('dotted');
        }else {
            if (randomPercentage() < 30) {
                span.style.fontSize = '12vmin';
                span.style.textTransform = 'upperCase';
            }
        }    
        return span.outerHTML;
    }else {
        return '</span> <span class="word">';
    }
}

function refillColorBag(){
    colorBag = ['#ff0700', '#ff0700', '#ff0700',
                    '#00ff65', '#00ff65', '#00ff65',
                    '#ffef00', '#ffef00', '#ffef00',
                    '#00b4ff', '#00b4ff', '#00b4ff',
                    '#ff00c9', '#ff00c9', '#ff00c9',
                    '#ff6d00', '#ff6d00', '#ff6d00'];
}

function fridgeLetterify() {
    const chars = fridgeText.textContent.split('');
    const spans = chars.map(addStyling);
    const lettering = '<span class="word">' + spans.join('') + '</span>';
    fridgeText.innerHTML = lettering;
};

fridgeLetterify();