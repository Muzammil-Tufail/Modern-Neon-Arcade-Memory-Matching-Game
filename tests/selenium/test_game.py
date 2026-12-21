from selenium import webdriver
from selenium.webdriver.common.by import By

def test_memory_game_title():
    driver = webdriver.Chrome()

    try:
        driver.get("http://localhost:8080")

        assert driver.title

        assert driver.find_elements(By.TAG_NAME, "body")

    finally:
        driver.quit()
