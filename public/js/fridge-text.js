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

const vminPx = Math.min(window.innerWidth, window.innerHeight) / 100;

function makeMagnet(letter){
    const span = document.createElement('span');
    span.classList.add('magnet');
    span.textContent = randomPercentage() > 70 ? letter.toUpperCase(): letter.toLowerCase();
    span.style.color = randomColor();
    span.style.setProperty('--angle', randomAngle() + 'deg');
    if (letter === 'i' || letter === 'j') {
        span.classList.add('dotted');
    } 
    
    return span;

}

function randomLetter() {
    const alphabet = 'abcdefghijklmnopqrstuvwxyz';
    return alphabet[Math.floor(Math.random() * alphabet.length)];
}

function overlaps(a, b, gap) {
    return !(a.right  + gap < b.left  ||
             a.left   - gap > b.right ||
             a.bottom + gap < b.top   ||
             a.top    - gap > b.bottom);
}

function placeStrayMagnets(count) {
    const door = document.querySelector('.freezer-door');
    const doorBox = door.getBoundingClientRect();
    const keepAway = [
        fridgeText.getBoundingClientRect(),
        document.querySelector('.tagline').getBoundingClientRect()
    ];

    for (let n = 0; n < count; n++) {
        const magnet = makeMagnet(randomLetter());
        magnet.classList.add('stray');
        magnet.setAttribute('aria-hidden', 'true');
        door.appendChild(magnet);

        const w = magnet.offsetWidth;
        const h = magnet.offsetHeight;
        let placed = false;

        for (let attempt = 0; attempt < 50 && !placed; attempt++) {
            const x = Math.random() * (doorBox.width - w);
            const y = Math.random() * (doorBox.height - h);

            const box = {
                left: doorBox.left + x,  right:  doorBox.left + x + w,
                top:  doorBox.top + y,   bottom: doorBox.top + y + h
            };

            if (keepAway.every(other => !overlaps(box, other, 30))) {
                const fromCenter = (x - doorBox.width / 2) / vminPx;   // left edge, relative to door center
                magnet.style.left = `calc(50% + ${fromCenter}vmin)`;
                magnet.style.top  = (y / vminPx) + 'vmin';
                keepAway.push(box);   
                placed = true;
            }
        }

        if (!placed) magnet.remove();   
    }
}












function fridgeLetterify() {
    const chars = fridgeText.textContent.split('');
    const spans = chars.map(addStyling);
    const lettering = '<span class="word">' + spans.join('') + '</span>';
    fridgeText.innerHTML = lettering;
};










fridgeLetterify();
// document.fonts.ready.then(() => placeStrayMagnets(10));