const canvas = document.querySelector('canvas');
const c = canvas.getContext('2d');

canvas.width = 1440
canvas.height = 480

c.fillRect(0, 0, canvas.width, canvas.height)

const gravity = 0.2

const background = new Sprite({
    position: {
        x: 0,
        y: 0
    },
    imageSrc: './assets/Forest/Preview/bg1.png'
})

const player = new Fighter({
    position: {
        x: 0,
        y: 0,
    },
    velocity: {
        x: 0,
        y: 0,
    },
    offset: {
        x: 0,
        y: 0
    },
    imageSrc: './assets/King/Sprites/idle.png',
    framesMax: 8,
    scale: 2.5,
    offset: {
        x: 100,
        y: 100,
    },
    sprites: {
        idle: {
            imageSrc: './assets/King/Sprites/idle.png',
            framesMax: 8
        },
        run: {
            imageSrc: './assets/King/Sprites/Run.png',
            framesMax: 8
        },
        jump: {
            imageSrc: './assets/King/Sprites/Jump.png',
            framesMax: 2
        },
        fall: {
            imageSrc: './assets/King/Sprites/Fall.png',
            framesMax: 2
        },
        attack: {
            imageSrc: './assets/King/Sprites/Attack.png',
            framesMax: 4
        },
    }
})

const enemy = new Fighter({
    position: {
        x: 400,
        y: 100,
    },
    velocity: {
        x: 0,
        y: 0
    },
    color: 'red',
    offset: {
        x: -50,
        y: 0,
    },
    imageSrc: './assets/Wizzard/Sprites/idle.png',
    framesMax: 8,
    scale: 2.5,
    offset: {
        x: -450,
        y: 250,
    },
    sprites: {
        idle: {
            imageSrc: './assets/Wizzard/Sprites/idle.png',
            framesMax: 8
        },
        run: {
            imageSrc: './assets/Wizzard/Sprites/Run.png',
            framesMax: 8
        },
        jump: {
            imageSrc: './assets/Wizzard/Sprites/Jump.png',
            framesMax: 2
        },
        fall: {
            imageSrc: './assets/Wizzard/Sprites/Fall.png',
            framesMax: 2
        },
        attack: {
            imageSrc: './assets/Wizzard/Sprites/Attack1.png',
            framesMax: 8
        },
    }
})

player.draw();
enemy.draw();
console.log(player);
console.log(enemy)

const keys = {
    q: {
        pressed: false
    },

    d: {
        pressed: false
    },

    z: {
        pressed: false
    },

    ArrowRight: {
        pressed: false
    },

    ArrowLeft: {
        pressed: false
    },

    ArrowUp: {
        pressed: false
    }
}


decreaseTimer()

function animate() {
    window.requestAnimationFrame(animate)
    c.fillStyle = 'yellow'
    c.fillRect(0, 0, canvas.width, canvas.height)
    background.update()
    player.update()
    enemy.update()

    player.velocity.x = 0
    enemy.velocity.x = 0

    //player move

    if (keys.q.pressed && player.lastkey === 'q') {
        player.velocity.x = -3
        player.switchSprite('run')

    } else if (keys.d.pressed && player.lastkey === 'd') {
        player.velocity.x = 3
        player.switchSprite('run')

    } else {
        player.switchSprite('idle')
    }

    if (player.velocity.y < 0) {
        player.switchSprite('jump')

    } else if (player.velocity.y > 0){
        player.switchSprite('fall')
    }

    //enemy move

    if (keys.ArrowLeft.pressed && enemy.lastkey === 'ArrowLeft') {
        enemy.velocity.x = -3
        enemy.switchSprite('run')

    } else if (keys.ArrowRight.pressed && enemy.lastkey === 'ArrowRight') {
        enemy.velocity.x = 3
        enemy.switchSprite('run')

    } else {
        enemy.switchSprite('idle')
    }

    if (enemy.velocity.y < 0) {
        enemy.switchSprite('jump')
    }
    else if (enemy.velocity.y > 0){
        enemy.switchSprite('fall')
    }
    //Hitbox
    if (
        rectangularCollision({
            rectangle1: player,
            rectangle2: enemy,
        }) &&
        player.isAttacking
    ) {
        player.isAttacking = false
        console.log('Player attack is sucessfull')
        enemy.health -= 10
        document.querySelector('#enemyHealth').style.width = enemy.health + '%'
    }

    if (
        rectangularCollision({
            rectangle1: enemy,
            rectangle2: player,
        }) &&
        enemy.isAttacking
    ) {
        enemy.isAttacking = false
        console.log('ennemy attack succesfull')
        player.health -= 10
        document.querySelector('#playerHealth').style.width = player.health + '%'
    }

    //end game health
    if (enemy.health <= 0 || player.health <= 0) {
        determineWinner({
            player,
            enemy,
            timerID
        })
    }
}

animate()

window.addEventListener('keydown', (event) => {
    console.log(event.key)
    switch (event.key) {
        //player move
        case 'd':
            keys.d.pressed = true
            player.lastkey = 'd'
            break
        case 'q':
            keys.q.pressed = true
            player.lastkey = 'q'
            break
        case 'z':
            player.velocity.y = -8
            break
        case ' ':
            player.attack()
            break


            // enemy move
        case 'ArrowRight':
            keys.ArrowRight.pressed = true
            enemy.lastkey = 'ArrowRight'
            break
        case 'ArrowLeft':
            keys.ArrowLeft.pressed = true
            enemy.lastkey = 'ArrowLeft'
            break
        case 'ArrowUp':
            enemy.velocity.y = -8
            break
        case 'ArrowDown':
            enemy.attack()
            break
    }

})

window.addEventListener('keyup', (event) => {
    switch (event.key) {
        //player move
        case 'd':
            keys.d.pressed = false
            break
        case 'q':
            keys.q.pressed = false
            break

            //enemy move
        case 'ArrowRight':
            keys.ArrowRight.pressed = false
            break
        case 'ArrowLeft':
            keys.ArrowLeft.pressed = false
    }
})