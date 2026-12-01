// Password helpers
function checkPassword() {
    let passwd = document.getElementById("password").value;
    let cfpasswd = document.getElementById("cfpassword").value;
    let mesg = document.getElementById("message");

    if (passwd == cfpasswd) {
        mesg.style.color = "green";
        mesg.innerHTML = "Passwords match!";
    }
    else {
        mesg.style.color = "red";
        mesg.innerHTML = "Passwords do not match";
    }
}

function isPassword_safe() {
    let pwd = document.getElementById("password").value;
    let msg = "";

    document.getElementById("passwords_strength").style.color = "red";

    // restricted words 
    if (pwd.includes("band") || pwd.includes("music") || pwd.includes("mpanta")
        || pwd.includes("mousiki")) {
        msg = "Restricted word in password";
        document.getElementById("passwords_strength").innerHTML = msg;
        return false;
    }

    // counts the number of digits within the password
    let nod = 0;
    for (let i = 0; i < pwd.length; i++) {
        if (!isNaN(pwd[i])) {
            nod++;
        }
    }

    // checks if a character appears more than half of the times.
    let hf = 0;
    let freq = 0;   // frequency of the current character.
    for (let i = 0; i < pwd.length; i++) {
        // counting the occurances of each character.
        for (let j = 0; j < pwd.length; j++) {
            if (pwd[i] == pwd[j])
                freq++;
        }
        if (freq > hf)
            hf = freq;
        freq = 0;
    }

    if ((nod / pwd.length) >= 0.4) {
        msg = "Weak password";
        document.getElementById("passwords_strength").innerHTML = msg;
        return false;
    }
    else if (hf > pwd.length / 2) {
        msg = "Weak password";
        document.getElementById("passwords_strength").innerHTML = msg;
        return false;
    }
    else if (meets_requirements(pwd)) {
        msg = "Strong password";
        document.getElementById("passwords_strength").style.color = "green";
    }
    else {
        document.getElementById("passwords_strength").style.color = "grey";
        msg = "Medium password";
    }

    document.getElementById("passwords_strength").innerHTML = msg;
    return true;
}

function showPass() {
    if (document.getElementById("password").type === "text") {
        document.getElementById("password").type = "password";
        document.getElementById("cfpassword").type = "password";
        document.getElementById("togglePass").innerText = "Show Password";
    }
    else {
        document.getElementById("password").type = "text";
        document.getElementById("cfpassword").type = "text";
        document.getElementById("togglePass").innerText = "Hide Password";
    }
}

// Checks if the string contains a digit, a symbol, a lowercase letter, and an uppercase letter
function meets_requirements(str) {
    return /\d/.test(str) &&                // Contains at least a digit,
        /[^a-zA-Z0-9]/.test(str) &&         // at least a symbol
        /[a-z]/.test(str) &&                // at least a lowercase letter
        /[A-Z]/.test(str);                  // at least an uppercase letter
}

// Login/Register loaders
function loadUserLogin() {
    $("#form-div").show();
    $("#registration-info").hide();
    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function () {
        if (this.readyState == 4 && this.status == 200) {
            document.getElementById("form-container").innerHTML = this.responseText;
        }
    };
    xhttp.open("GET", "forms/userLogin.html", true);
    xhttp.send();
}

function loadBandLogin() {
    $("#form-div").show();
    $("#registration-info").hide();
    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function () {
        if (this.readyState == 4 && this.status == 200) {
            document.getElementById("form-container").innerHTML = this.responseText;
        }
    };
    xhttp.open("GET", "forms/bandLogin.html", true);
    xhttp.send();
}

function loadAdminLogin() {
    $("#form-div").show();
    $("#registration-info").hide();
    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function () {
        if (this.readyState == 4 && this.status == 200) {
            document.getElementById("form-container").innerHTML = this.responseText;
        }
    };
    xhttp.open("GET", "forms/adminLogin.html", true);
    xhttp.send();
}

function loadUserForm() {
    $("#form-div").show();
    $("#registration-info").hide();
    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function () {
        if (this.readyState == 4 && this.status == 200) {
            document.getElementById("form-container").innerHTML = this.responseText;
        }
    };
    xhttp.open("GET", "forms/userForm.html", true);
    xhttp.send();
}

function loadBandForm() {
    $("#form-div").show();
    $("#registration-info").hide();
    var xhttp = new XMLHttpRequest();
    xhttp.onreadystatechange = function () {
        if (this.readyState == 4 && this.status == 200) {
            document.getElementById("form-container").innerHTML = this.responseText;
        }
    };
    xhttp.open("GET", "forms/bandForm.html", true);
    xhttp.send();
}

// Login Requests
function loginUser() {
    console.log("Trying to login - user");
    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
        if (xhr.readyState === 4 && xhr.status === 200) {
            console.log("Successfully logged in as user");
            const response = JSON.parse(this.responseText);
            logged_username = response.user.username;
            role = response.user.type;
            console.log("Logged in as : ", logged_username);
            console.log("Role : ", role);

            alert("Logged in as user");

            
            refresh();
        } else if (xhr.status !== 200) {
            alert("Log in failed");
            console.log("Login failed");
        }
    };
    var data = $('#user-login').serialize();
    xhr.open("POST", "loginUser");
    xhr.setRequestHeader
        ('Content-type', 'application/x-www-form-urlencoded');
    xhr.send(data);
}

function loginBand() {
    console.log("Trying to login - band");
    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
        if (xhr.readyState === 4 && xhr.status === 200) {
            console.log("Successfully logged in as band");
            const response = JSON.parse(this.responseText);
            logged_username = response.user.username;
            role = response.user.type;
            console.log("Logged in as : ", logged_username);
            console.log("Role : ", role);

            alert("Logged in as band");

            refresh();
        } else if (xhr.status !== 200) {
            alert("Log in failed.");
            console.log("Login failed");
        }
    };
    var data = $('#band-login').serialize();
    xhr.open("POST", "loginBand");
    xhr.setRequestHeader
        ('Content-type', 'application/x-www-form-urlencoded');
    xhr.send(data);
}

function loginAdmin() {
    console.log("Trying to login - admin");
    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
        if (xhr.readyState === 4 && xhr.status === 200) {
            console.log("Successfully logged in as admin");
            const response = JSON.parse(this.responseText);
            logged_username = response.user.username;
            role = response.user.type;
            console.log("Logged in as : ", logged_username);
            console.log("Role : ", role);

            alert("Logged in as admin");
            
            refresh();
        } else if (xhr.status !== 200) {
            alert("Can't log in as admin");
            console.log("Login failed");
        }
    };
    var data = $('#admin-login').serialize();
    xhr.open("POST", "loginAdmin");
    xhr.setRequestHeader
        ('Content-type', 'application/x-www-form-urlencoded');
    xhr.send(data);
}

// Register Requests
function registerUser(myForm) {
    const fd = new FormData(myForm);
    const data = {};

    fd.forEach((value, key) => (data[key] = value));

    // stop submission if password is weak
    if (!isPassword_safe())
        return false;

    //$("#info").html(`<h3>Submitted from: ${myForm.id}</h3>`);
    //$("#info").append(`<pre>${JSON.stringify(data, null, 2)}</pre>`);

    console.log("User-form filled, validating address!")
    validateAddress(function (lat, lon) {
        // adding lat and lon before passing json
        data.lat = lat;
        data.lon = lon;
        console.log("lat & lon: ", lat, lon);

        var jsonData = JSON.stringify(data);
        // request
        var xhr = new XMLHttpRequest();
        xhr.onload = function () {
            if (xhr.readyState === 4 && xhr.status === 200) {
                $("#form-div").hide();

                const user = JSON.parse(this.responseText);
                alert("Succesful registration");
                console.log("Successfully registered as", user.username);
            } else if (xhr.status !== 200) {
                alert("Failed to register");
                console.log("Couldn't register.");
            }
        };

        xhr.open('POST', 'registerUser');
        xhr.setRequestHeader("Content-type", "application/json");
        xhr.send(jsonData);
    });

    return false;
}

function registerBand(myForm) {
    const fd = new FormData(myForm);
    const data = {};

    fd.forEach((value, key) => (data[key] = value));
    var jsonData = JSON.stringify(data);

    // stop submission if password is weak
    if (!isPassword_safe())
        return false;

    console.log("Band-form filled, therefore not validating address!")

    // request
    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
        if (xhr.readyState === 4 && xhr.status === 200) {
            $("#form-div").hide();

            const band = JSON.parse(this.responseText);
            alert("Succesfully registered");
            console.log("Successfully registered as", band.username);
        } else if (xhr.status !== 200) {
            alert("Could not register");
            console.log("Couldn't register");
        }
    };

    xhr.open('POST', 'registerBand');
    xhr.setRequestHeader("Content-type", "application/json");
    xhr.send(jsonData);

    return false;
}

function validateAddress(callback) {
    const data = null;
    const xhr = new XMLHttpRequest();
    xhr.withCredentials = true;

    xhr.addEventListener("readystatechange", function () {
        if (this.readyState === this.DONE) {
            const obj = JSON.parse(xhr.responseText);
            console.log("API RESPONSE:", obj);
            if (!Array.isArray(obj) || obj.length === 0) {
                lat = 0;
                lon = 0;

                if (typeof callback === "function") {
                    callback(lat, lon);
                }
                return;
            }
            lat = obj[0].lat;
            lon = obj[0].lon;

            if (typeof callback === "function") {
                callback(lat, lon);
            }
        }
    });

    var addressName = document.getElementById("address").value;
    var city = document.getElementById("city").value;
    var country = document.getElementById("country").selectedOptions[0].text;
    console.log(country);
    if (country !== "Greece") {
        console.log("Η υπηρεσία ειναι διαθέσιμη μόνο στην Ελλάδα!");
        if (typeof callback === "function") {
            callback(0, 0);
        }
        return;
    }
    var address = addressName + " " + city + " " + country;

    xhr.open("GET", "https://forward-reverse-geocoding.p.rapidapi.com/v1/search?q=" + address + "&acceptlanguage=en&polygon_threshold=0.0");
    xhr.setRequestHeader("x-rapidapi-host", "forward-reverse-geocoding.p.rapidapi.com");
    xhr.setRequestHeader("x-rapidapi-key", 'a733e335aamsh707f1f99d6b6911p18b10fjsn49e00bf13e30');
    xhr.send(data);
}

// Update user/band
function updateUser(form) {
    if (!isPassword_safe())
        return false;

    const pl_data = {
        password: form.password.value,
        firstname: form.firstname.value.trim(),
        lastname: form.lastname.value.trim(),
        birthdate: form.birthdate.value,
        gender: form.gender.value,
        country: form.country.value,
        city: form.city.value.trim(),
        address: form.address.value.trim(),
        telephone: form.telephone.value.trim()
    };

    const xhr = new XMLHttpRequest;
    xhr.onload = function () {
        if(xhr.readyState === 4 && xhr.status === 200) {
            $("#registration-info").show();

            alert("Changes successfully made");
            console.log("Successfully saved changes.");

            $("#registration-info").html(`
                    <h3> Successfully saved changes </h3>
            `);
        } else if (xhr.status !== 200) {
            alert("Didn't update");
            console.log("Could not save changes.");
            document.getElementById('registration-info')
                    .innerHTML = xhr.responseText;
        }
    }

    xhr.open('PUT', 'updateUser');
    xhr.setRequestHeader("Content-type", "application/json");
    xhr.send(JSON.stringify(pl_data));
}

function updateBand(form) {
    if (!isPassword_safe())
        return false;

    const pl_data = {
        password: form.password.value,
        band_name: form.band_name.value.trim(),
        music_genres: form.music_genres.value.trim(),
        band_description: form.band_description.value.trim(),
        members_number: Number(form.members_number.value),
        foundedYear: Number(form.foundedYear.value),
        band_city: form.band_city.value.trim(),
        telephone: form.telephone.value.trim(),
        webpage: form.webpage.value.trim(),
        photo: form.photo.value.trim()
    };

    const xhr = new XMLHttpRequest;
    xhr.onload = function () {
        if(xhr.readyState === 4 && xhr.status === 200) {
            $("#registration-info").show();

            alert("Successfully saved changes.");
            console.log("Successfully saved changes.");

            $("#registration-info").html(`
                    <h3> Successfully saved changes </h3>
            `);
        } else if (xhr.status !== 200) {
            alert("Could not save changes");
            console.log("Could not save changes.");
            document.getElementById('registration-info')
                    .innerHTML = xhr.responseText;
        }
    }

    xhr.open('PUT', 'updateBand');
    xhr.setRequestHeader("Content-type", "application/json");
    xhr.send(JSON.stringify(pl_data));
}

// Logout
function logout() {
    var xhr = new XMLHttpRequest();
    xhr.onload = function () {
        if (xhr.readyState === 4 && xhr.status === 200) {
            role = "guest";
            alert("Logged out");
            refresh();

            console.log("Successful logout");
        } else if (xhr.status !== 200) {
            alert('Request failed. Returned status of ' + xhr.status);
        }
    };
    xhr.open('POST', 'logout');
    xhr.setRequestHeader('Content-type', 'application/x-www-form-urlencoded');
    xhr.send();
}