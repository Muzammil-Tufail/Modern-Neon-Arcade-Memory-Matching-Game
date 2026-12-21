"""Selenium UI tests for Memory Quest.

Run against any URL (default: local Docker container on port 8080):

    pip install selenium pytest
    # Windows PowerShell:  $env:BASE_URL="http://52.90.127.129:32502"
    # Linux / Mac:         export BASE_URL=http://52.90.127.129:32502
    pytest -v tests/selenium
"""
import os
import time

import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

BASE_URL = os.environ.get("BASE_URL", "http://localhost:8080")


@pytest.fixture
def driver():
    opts = webdriver.ChromeOptions()
    opts.add_argument("--window-size=1366,900")
    # opts.add_argument("--headless=new")   # uncomment to run without a window
    d = webdriver.Chrome(options=opts)
    d.get(BASE_URL)
    yield d
    d.quit()


def start_easy(d):
    d.find_element(By.CSS_SELECTOR, '.mode-play[data-mode="easy"]').click()
    WebDriverWait(d, 10).until(EC.visibility_of_element_located((By.ID, "game-board")))
    return d.find_elements(By.CSS_SELECTOR, "#game-board .memory-card")


def test_home_page_loads(driver):
    assert driver.title
    assert driver.find_element(By.ID, "play-now").is_displayed()


def test_five_game_modes_listed(driver):
    assert len(driver.find_elements(By.CSS_SELECTOR, ".mode-play")) == 5


def test_easy_mode_has_12_cards(driver):
    assert len(start_easy(driver)) == 12  # 3 x 4 grid = 6 pairs


def test_flipping_two_cards_counts_one_move(driver):
    cards = start_easy(driver)
    cards[0].click()
    cards[1].click()
    time.sleep(1.5)
    assert driver.find_element(By.ID, "moves-stat").text == "1"
    driver.save_screenshot("selenium_game_screenshot.png")


def test_restart_resets_moves(driver):
    cards = start_easy(driver)
    cards[0].click()
    cards[1].click()
    time.sleep(1.5)
    driver.find_element(By.ID, "restart-button").click()
    time.sleep(0.5)
    assert driver.find_element(By.ID, "moves-stat").text == "0"
