
const menumusic = new Audio("audio/music_brawl_draft_95bpm.mp3");
const addedbon = new Audio("audio/ui_ranked_rankup_intra_01.mp3");

let heroguesser = "temp";
let guesser = 0;

addedbon.volume = 0.2;
menumusic.play();
menumusic.volume = 0.3;

menumusic.addEventListener('ended', function () {
  this.currentTime = 0;
  this.play();
}, false);


const rosteraudioArray = ["audio/music_stinger_ks_01.mp3", "audio/music_stinger_ks_02.mp3", "audio/music_stinger_ks_03.mp3",
  "audio/music_stinger_ks_04.mp3", "audio/music_stinger_ks_05.mp3", "audio/music_stinger_ks_06.mp3",
  "audio/music_stinger_ks_07.mp3", "audio/music_stinger_ks_08.mp3", "audio/music_stinger_ks_09.mp3",
  "audio/music_stinger_ks_10.mp3"];

// Music Init //

let totalCount = 38; // Hero Count

/// Display Counter /////////////////////////////////////
const incorrectanswer = document.getElementById("Val1");
const correctanswer = document.getElementById("Val2");
const streak = document.getElementById("Val3");
/// Display Counter /////////////////////////////////////


let streakinternal = 0; // Streak Counter Internal
let correctinternal = 0; // correct Counter Internal
let incorrectinternal = 0; // incorrect Counter Internal

// Hero Input Bar ///////////////////////////////////////
const heroName = document.querySelector(".HeroBar");
const heroes = heroName.value;
var heroinput = "";

const liveInput = document.getElementById('heroname');

let attempts = 3;

liveInput.addEventListener('input', (e) => {

  heroinput = e.target.value;
  console.log('Live value:', e.target.value);
});
// Hero Input Bar ///////////////////////////////////////

// Init Please :)
NewRoster();
AddHeroRender(Id);
AOS.init();
// Init Please :)


// Checker //
let checker = document.getElementById('btn1');

checker.addEventListener('click', event => {
  console.log('button clicked');
  CheckHero(Id, heroinput, checks);
});
// Checker //

// Checker //
let hardmodesetting = 0;


let hardmodebut = document.getElementById('btnhard');


hardmodebut.addEventListener('click', event => {
  console.log('button clicked');
  if (attempts == 3)
    hardmode();
});

// leave it
function startMainMusic() {
  menumusic.play();
  menumusic.currentTime = 0.0;
}

async function getStringFromServer() {
  const response = await fetch('http://localhost:3000/api/message');
  const data = await response.json();
  
  heroguesser = data.message;
  console.log(heroguesser);
  
        let list = document.querySelector("#Predict");

        let out = `           <h2 class="PredictText">Hero Guesser: ${data.message}</h2>   `
        list.innerHTML = out;
        console.log("New Hero is: ",data.message);
}


function hardmode() {
  let ButtonClickGen;
  const hardmodebuttonclick = ["", "audio/ui_menu_press_big_01.mp3", "audio/ui_menu_press_big_02.mp3", "audio/ui_menu_press_big_03.mp3"];
  ButtonClickGen = Math.ceil(Math.random() * 3); // Calc Button
  const hardmodeclick = new Audio(hardmodebuttonclick[ButtonClickGen]);
  hardmodeclick.volume = 0.3;
  hardmodeclick.play();
  console.log(ButtonClickGen);
  if (hardmodesetting == 0) {
    hardmodesetting = 1;
    document.getElementById('btnhard').style.backgroundImage = "url(images/hardmode_on.png)";

  }
  else if (hardmodesetting == 1) {
    hardmodesetting = 0;
    document.getElementById('btnhard').style.backgroundImage = "url(images/hardmode_off.png)";

  }
  else {
    hardmodesetting = 0;
    document.getElementById('btnhard').style.backgroundImage = "url(images/hardmode_off.png)";
  }
}

async function AddHeroRender(Id) {

  try {

    const response = await fetch("heroes.json");
    const hero = await response.json();

    let list = document.querySelector("#HeroScenePanel");

    let out = `      <img data-aos="fade-left" data-aos-duration="2000"  data-aos-anchor-placement="right-bottom" class="imagesize" src="${hero[Id].images.selection_image}">      `
    list.innerHTML = out;

  }
  catch (error) {
    console.error(error);
  }

}

var checks = 0;
let timeoutID;


let death = new Audio("audio/music_stinger_player_death.mp3");
death.volume = 0.3;
let respawn = new Audio("audio/music_stinger_player_respawn.mp3");



async function CheckHero(Id, heroinput, check) {


  try {
    document.getElementById('CorrectText').style.visibility = "visible";

    let ButtonClickGen;
    const hardmodebuttonclick = ["audio/ui_meepmop_01.mp3", "audio/ui_prematch_vote_01.mp3", "audio/ui_prematch_vote_02.mp3", "audio/ui_prematch_vote_03.mp3"];
    ButtonClickGen = Math.ceil(Math.random() * 3); // Calc Button

    const response = await fetch("heroes.json");
    const hero = await response.json();

    console.log(heroinput);
    console.log(hero[Id].name);
    console.log(check);

    var gone = 0;
    const firstblood = new Audio(rosteraudioArray[streakinternal]);
    firstblood.volume = 0.5;

    if (heroinput === "") {
      const hardmodeclick = new Audio(hardmodebuttonclick[0]);
      hardmodeclick.volume = 0.1;
      hardmodeclick.play();
    }
    else {
      const hardmodeclick = new Audio(hardmodebuttonclick[ButtonClickGen]);
      hardmodeclick.volume = 0.1;
      hardmodeclick.play();
    }


    if (hardmodesetting == 1) {
      checker.disabled = true;
      if (heroinput.localeCompare(hero[Id].name, undefined, { sensitivity: 'accent' }) === 0) {
        document.getElementById('btn1').style.visibility = "hidden";
        let list = document.querySelector("#CorrectText");

        let out = `           <h2 class="CorrectText">Correct</h2>   `
        list.innerHTML = out;

        firstblood.pause();
        menumusic.pause();
        respawn.pause();
        firstblood.play();
        clearTime();
        setTimeout(StartTimeout, 100);
        death.pause();


        correctanswer.innerHTML++;
        correctinternal += 1;
        streak.innerHTML++;
        streak.classList.add("playAnimBig");
        correctanswer.classList.add("playAnimBig");
        setTimeout(PlayAnimTag, 1000);

        if (streakinternal == 9) {
          streakinternal = 1;
        }
        else {
          streakinternal += 1;
        }
        addedbon.play();

        gone = 1;

        
        if(heroguesser == hero[Id].name)
        {
          console.log("Hero Guesser was true!");
          guesser + 1;
        }
        else
        {
          console.log("Hero Guesser was wrong!");
        }
      }
      else if (heroinput === "") {
        let list = document.querySelector("#CorrectText");

        let out = `           <h2 class="InputisReq">Input is required!</h2>   `
        list.innerHTML = out;
        gone = 0;
        checker.disabled = false;

      }
      else {
        document.getElementById('btn1').style.visibility = "hidden";
        let list = document.querySelector("#CorrectText");

        let out = `           <h2 class="IncorrectText">Incorrect</h2>   `
        list.innerHTML = out;
        gone = 1;
        checks = checks + 1;
        console.log(checks);

        menumusic.pause();
        respawn.pause();
        firstblood.pause();
        death.play();

        incorrectanswer.innerHTML++;
        streak.innerHTML = 0;
        if (streakinternal > 0) {
          streak.classList.add("playAnimFail");
          setTimeout(PlayAnimTag, 1500);
        }
        streakinternal = 0;
        incorrectinternal += 1;

        if(heroguesser == hero[Id].name)
        {
          console.log("Hero Guesser was true!");
          guesser + 1;
        }
        else
        {
          console.log("Hero Guesser was wrong!");
        }



      }
    }
    else if (hardmodesetting == 0) {
      console.log("hardmode is off");
      if (heroinput.localeCompare(hero[Id].name, undefined, { sensitivity: 'accent' }) === 0) {
        document.getElementById('btn1').style.visibility = "hidden";
        let list = document.querySelector("#CorrectText");

        let out = `           <h2 class="CorrectText">Correct</h2>   `
        list.innerHTML = out;

        firstblood.pause();
        menumusic.pause();
        respawn.pause();
        firstblood.play();
        clearTime();
        setTimeout(StartTimeout, 100);
        death.pause();


        correctanswer.innerHTML++;
        correctinternal += 1;
        streak.innerHTML++;
        streak.classList.add("playAnimBig");
        correctanswer.classList.add("playAnimBig");
        setTimeout(PlayAnimTag, 1000);
        if (streakinternal == 9) {
          streakinternal = 1;
        }
        else {
          streakinternal += 1;
        }
        addedbon.play();


        gone = 1;

        if(heroguesser == hero[Id].name)
        {
          console.log("Hero Guesser was true!");
        }
        else
        {
          console.log("Hero Guesser was wrong!");
        }
      }
      else if (heroinput === "") {
        let list = document.querySelector("#CorrectText");

        let out = `           <h2 class="InputisReq">Input is required!</h2>   `
        list.innerHTML = out;
        gone = 0;
        checker.disabled = false;

      }
      else if (attempts == 0) {
        checker.disabled = true;
        document.getElementById('btn1').style.visibility = "hidden";
        let list = document.querySelector("#CorrectText");

        let out = `           <h2 class="IncorrectTextwAns">Correct Answer: ${hero[Id].name}</h2>   `
        list.innerHTML = out;
        gone = 1;
        checks = checks + 1;
        console.log(checks);

        menumusic.pause();
        respawn.pause();
        firstblood.pause();
        death.play();

        incorrectanswer.innerHTML++;
        streak.innerHTML = 0;
        if (streakinternal > 0) {
          streak.classList.add("playAnimFail");
          setTimeout(PlayAnimTag, 1500);
        }
        streakinternal = 0;
        incorrectinternal += 1;

        if(heroguesser == hero[Id].name)
        {
          console.log("Hero Guesser was true!");
        }
        else
        {
          console.log("Hero Guesser was wrong!");
        }


      }
    }


    if (gone == 1) {
      let list2 = document.querySelector("#ButtonRetry");

      let out = `<div  id="trig1" onclick="OnClickRetry()" onmouseover="AddSoundHover()" class="HeaderContainer">
                        <div class="HeaderOrangeBox"></div>
                            <h2 class="HeaderText">Continue</h2>
                     </div> `

      list2.innerHTML = out;
      const twigger = document.getElementById('trig1');
      document.getElementById('ButtonRetry').style.visibility = "visible";

      twigger.addEventListener('click', event => {
        console.log('button clicked');
        checker.disabled = false;
        NewRoster();
      });
    }

    if (attempts == 3 && hardmodesetting == 0 && heroinput != "") {
      let list = document.querySelector("#CorrectText");

      let out = `           <h2 class="AttemptText">Attempt 3/3</h2>   `
      list.innerHTML = out;
    }
    else if (attempts == 2 && hardmodesetting == 0 && heroinput != "") {
      let list = document.querySelector("#CorrectText");

      let out = `           <h2 class="AttemptText">Attempt 2/3</h2>   `
      list.innerHTML = out;
    }
    else if (attempts == 1 && hardmodesetting == 0 && heroinput != "") {
      let list = document.querySelector("#CorrectText");

      let out = `           <h2 class="AttemptText">Attempt 1/3</h2>   `
      list.innerHTML = out;
    }

    if (heroinput != "") {
      attempts -= 1;
      console.log("Attempts Left:" + attempts);
    }

  }
  catch (error) {
    console.error(error);
  }
  finally {
  }
}


function PlayAnimTag() {
  streak.classList.remove("playAnimBig");
  streak.classList.remove("playAnimFail");
  correctanswer.classList.remove("playAnimBig");

  correctanswer.classList.add("playAnim");
  streak.classList.add("playAnim");
}

function StartTimeout() {
  timeoutID = setTimeout(PlayMenuMusic, 6000);
}

function clearTime() {
  clearTimeout(timeoutID);
  console.log("Time removed");
}

function AddSoundHover() {
  let ButtonClickGen;
  const rosteraudioArray2 = ["audio/ui_roster_card_hover_01.mp3", "audio/ui_roster_card_hover_02.mp3", "audio/ui_roster_card_hover_03.mp3",
    "audio/ui_roster_card_hover_04.mp3", "audio/ui_roster_card_hover_05.mp3", "audio/ui_roster_card_hover_06.mp3",
    "audio/ui_roster_card_hover_07.mp3", "audio/ui_roster_card_hover_08.mp3", "audio/ui_roster_card_hover_09.mp3",
    "audio/ui_roster_card_hover_10.mp3"];
  ButtonClickGen = Math.ceil(Math.random() * 9); // Calc Button
  const hardmodeclick = new Audio(rosteraudioArray2[ButtonClickGen]);
  hardmodeclick.volume = 0.3;
  hardmodeclick.play();
}

function OnClickRetry() {
  let ButtonClickGen;
  const hardmodebuttonclick = ["", "audio/ui_menu_press_big_01.mp3", "audio/ui_menu_press_big_02.mp3", "audio/ui_menu_press_big_03.mp3"];
  ButtonClickGen = Math.ceil(Math.random() * 3); // Calc Button
  const hardmodeclick = new Audio(hardmodebuttonclick[ButtonClickGen]);
  hardmodeclick.volume = 0.3;
  hardmodeclick.play();
}

function PlayMenuMusic() {
  menumusic.play();
  menumusic.currentTime = 0.0;

}

async function NewRoster() {
  Id = Math.ceil(Math.random() * totalCount); // Calc ID

  console.log(Id); // log ID
  AddHeroRender(Id); // Add new Hero Render

  attempts = 3;

  console.log(correctanswer, incorrectanswer); // not needed

  // reset elements
  document.getElementById('btn1').style.visibility = "visible";
  document.getElementById('CorrectText').style.visibility = "hidden";
  document.getElementById('ButtonRetry').style.visibility = "hidden";
  document.getElementById('heroname').value = '';
  document.getElementById('heroname').innerHTML = '';

  heroinput = ""; // reset input
  getStringFromServer();
  

  // anims
  correctanswer.classList.add("playAnim");
  streak.classList.add("playAnim");
  incorrectanswer.classList.add("playAnim");
}

death.addEventListener('ended', function () {
  menumusic.play();
  menumusic.currentTime = 0.0;
}, false);

